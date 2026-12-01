import { supabase } from './supabase'
import { isAnonimo, mascararJson } from './anonimo'

const IS_DEV = process.env.NODE_ENV !== 'production'

// Os dados vêm de caches JSON (data/*-cache.json) que mudam a cada rodada de
// scripts/build-*-cache.js + deploy. 10 min: evita refazer a requisição ao
// trocar de aba e voltar, sem deixar aba aberta mostrando número de horas
// atrás misturado com número novo (era 24h até 2026-11-03).
const CACHE_TTL_MS = 10 * 60 * 1000
// Rotas de dado em arquivo (data/*): só mudam no deploy — guardadas por até 6 h. A mistura de número velho com novo (motivo do corte pra 10 min em
// 2026-11-03) não acontece mais: o UpdateBanners esvazia este cache assim que vê um deploy novo (clearAuthFetchCache). Cada GET evitado é uma
// função a menos na Vercel — a CDN não cacheia nada do app logado (requisição com Authorization nunca é cacheada lá). 2026-11-18.
const CACHE_LONGO_MS = 6 * 60 * 60 * 1000
// Ficam nos 10 min: relatório gerado (texto de IA, data de geração — gerar de novo tem que gerar de novo) e rotas que leem o banco ao vivo.
const TTL_CURTO_PREFIXES = ['/api/gerar-', '/api/ppaic-rascunho', '/api/access-', '/api/admin-', '/api/conhecimento-', '/api/cache-status']

// Nunca cacheia: refletem estado de sessão/permissão, precisam estar sempre atuais.
const NO_CACHE_PREFIXES = ['/api/my-role', '/api/user-roles', '/api/users']

const cache = new Map<string, { expires: number; response: Response }>()

/** Esvazia o cache de respostas — chamar no logout, senão o próximo login na mesma aba vê dados do anterior (TTL de CACHE_TTL_MS). */
export function clearAuthFetchCache() {
  cache.clear()
}

function isCacheable(input: string, init: RequestInit): boolean {
  const method = (init.method ?? 'GET').toUpperCase()
  if (method !== 'GET') return false
  return !NO_CACHE_PREFIXES.some((p) => input.startsWith(p))
}

/**
 * fetch() que anexa o token da sessão atual no header Authorization e
 * cacheia respostas GET em memória por CACHE_TTL_MS — evita refazer a
 * mesma requisição toda vez que o usuário troca de aba e volta.
 * Passe `{ cache: 'no-store' }` pra forçar uma busca fresca (ex.: botão
 * "Atualizar") — a resposta fresca substitui a do cache, senão voltar
 * pra mesma cidade depois traria de novo o dado de antes do Atualizar.
 */
export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  // Modo Anônimo: relatórios/apresentações geram no servidor — avisa pra omitir o que não é do município (ver reportData.ts)
  if (isAnonimo() && input.startsWith('/api/gerar-')) input += `${input.includes('?') ? '&' : '?'}anonimo=1`
  const res = await authFetchRaw(input, init)
  // Modo Anônimo: troca nomes de unidade/escola/bairro (o cache acima guarda a resposta original). /api/filtros fica de fora (as Views usam o nome da cidade dali).
  if (!isAnonimo() || !res.ok || input.startsWith('/api/filtros') || !res.headers.get('content-type')?.includes('json')) return res
  try {
    const body = JSON.stringify(mascararJson(await res.clone().json()))
    return new Response(body, { status: res.status, headers: { 'content-type': 'application/json' } })
  } catch { return res }
}

async function authFetchRaw(input: string, init: RequestInit): Promise<Response> {
  const cacheable = isCacheable(input, init)

  if (cacheable && init.cache !== 'no-store') {
    const hit = cache.get(input)
    if (hit && hit.expires > Date.now()) return hit.response.clone()
  }

  const doFetch = async () => {
    if (IS_DEV) return fetch(input, init)

    // supabase.auth.getSession() pode tentar renovar o token via rede — se
    // isso travar (Supabase Auth lento/instável), a requisição nunca nem
    // saía do navegador (nenhum log chegava no servidor). Com timeout,
    // seguimos sem token nesse caso — a API responde 401 rápido em vez de
    // travar pra sempre. 15s (era 5s até 2026-09-23, ver mesmo ajuste em
    // app-client.tsx): 5s cortava renovação de token legítima pela metade,
    // virando 401 à toa logo após reload.
    const session = await Promise.race([
      supabase.auth.getSession().then((r) => r.data.session),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 15_000)),
    ]).catch(() => null)

    const headers = new Headers(init.headers)
    if (session?.access_token) headers.set('Authorization', `Bearer ${session.access_token}`)
    return fetch(input, { ...init, headers })
  }

  const res = await doFetch()

  if (cacheable && res.ok) {
    const ttl = TTL_CURTO_PREFIXES.some((p) => input.startsWith(p)) ? CACHE_TTL_MS : CACHE_LONGO_MS
    // Vence também à meia-noite: algumas rotas calculam "dias desde" contra hoje (ex.: DIAS ÚLT. VISITA da lista de famílias).
    const meiaNoite = new Date().setHours(24, 0, 0, 0)
    cache.set(input, { expires: Math.min(Date.now() + ttl, meiaNoite), response: res.clone() })
  }

  return res
}
