import { NextResponse } from 'next/server'
import { admin } from '@/lib/supabaseAdmin'
import { resolveRole, type Role } from './auth-guard'
import { ALL_PAGE_IDS } from './nav-items'
import { cidadeFromCookie } from './cidadeSession'
import { publicPageForRequest, PAGINAS_POR_CIDADE } from './publicHosts'

/**
 * Fonte única de "quais páginas um papel vê" — substitui o if/else fixo que
 * antes existia espalhado em src/lib/nav-items.ts, src/app/app-client.tsx e
 * nos `requireRole(req, [...])` das rotas de API. Papéis (inclusive os 4 de
 * sistema) e suas páginas vivem nas tabelas `roles`/`role_pages`
 * (migrations/2026-09-02_add-roles-role-pages.sql) — `admin` é o único caso
 * hardcoded aqui (sempre vê tudo, nunca precisa de linha na tabela).
 */

const IS_DEV = process.env.NODE_ENV !== 'production' && !process.env.VERCEL // bypass de auth só em dev local, nunca na Vercel

// Cache em memória (mesmo padrão de src/lib/authFetch.ts) — evita ida ao
// Supabase em toda checagem de permissão; papel/página mudam raramente.
const CACHE_TTL_MS = 60_000
let cache: { at: number; map: Map<string, string[]>; defaults: Map<string, string> } | null = null

async function loadRolePages() {
  if (cache && Date.now() - cache.at < CACHE_TTL_MS) return cache
  const { data } = await admin.from('role_pages').select('role_id, page_id')
  const map = new Map<string, string[]>()
  for (const row of data ?? []) {
    const arr = map.get(row.role_id) ?? []
    arr.push(row.page_id)
    map.set(row.role_id, arr)
  }
  // Página inicial por papel (migrations/2026-11-11_add-role-default-page.sql). Coluna ainda não criada → erro ignorado, sem página inicial.
  const { data: rs } = await admin.from('roles').select('id, default_page')
  const defaults = new Map<string, string>()
  for (const r of rs ?? []) if (r.default_page) defaults.set(r.id, r.default_page)
  cache = { at: Date.now(), map, defaults }
  return cache
}

/** Invalida o cache — chamar depois de editar roles/role_pages via API. */
export function invalidateRolePagesCache() {
  cache = null
}

export async function getRolePages(role: Role): Promise<string[]> {
  if (role === 'admin') return [...ALL_PAGE_IDS]
  const { map } = await loadRolePages()
  return map.get(role) ?? []
}

/** Página que abre primeiro para o papel (só vale se o papel ainda enxerga essa página); undefined = padrão do app. */
export async function getRoleDefaultPage(role: Role): Promise<string | undefined> {
  const { map, defaults } = await loadRolePages()
  const p = defaults.get(role)
  return p && (role === 'admin' || map.get(role)?.includes(p)) ? p : undefined
}

export async function roleHasAnyPage(role: Role, pages: string | string[]): Promise<boolean> {
  if (role === 'admin') return true
  const wanted = Array.isArray(pages) ? pages : [pages]
  const mine = await getRolePages(role)
  return wanted.some((p) => mine.includes(p))
}

/**
 * Equivalente a `requireRole`, mas checando por página em vez de lista fixa
 * de papéis — mesmo formato de retorno, troca 1:1 nos call sites das rotas.
 */
export async function requirePageAccess(
  req: Request,
  pages: string | string[],
): Promise<{ role: Role } | NextResponse> {
  if (IS_DEV) return { role: 'admin' }

  const publicPage = publicPageForRequest(req)
  const wanted = Array.isArray(pages) ? pages : [pages]
  if (publicPage && wanted.includes(publicPage)) {
    // "Painel Cidades - Educação" (ppi-educacao.vercel.app) exige login por
    // cidade — o header de host sozinho só é suficiente pra endpoint de
    // vitrine (hoje só /api/filtros, que pede ALL_PAGE_IDS pra alimentar o
    // dropdown de cidade do login — por isso o `wanted.length > 2`, nenhuma
    // rota de dado de verdade pede mais que 2 ids). Qualquer rota que peça
    // especificamente 'dashboard-educacao' exige o cookie assinado também
    // (ver src/lib/cidadeSession.ts), senão um curl direto no host veria
    // qualquer cidade sem senha. 'dashboard-ppaic' (ppaic-dados.vercel.app)
    // continua aberto — painel sem login, decisão de produto diferente.
    // (ppi-cidades.vercel.app, 'relatorio-dashboard', segue a mesma regra; só rotas de vitrine, hoje /api/filtros e /api/export-pdf, passam ALL_PAGE_IDS)
    const exigeCidadeTravada = PAGINAS_POR_CIDADE.includes(publicPage) && pages !== ALL_PAGE_IDS
    if (exigeCidadeTravada && cidadeFromCookie(req) === null) {
      return NextResponse.json({ error: 'Faça login com a senha da sua cidade' }, { status: 401 })
    }
    return { role: 'admin' }
  }

  const token = req.headers.get('authorization')?.replace('Bearer ', '')
  if (!token) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })

  const role = await resolveRole(token)
  if (!role) return NextResponse.json({ error: 'Sessão inválida' }, { status: 401 })

  if (!(await roleHasAnyPage(role, pages))) {
    return NextResponse.json({ error: 'Acesso restrito' }, { status: 403 })
  }

  return { role }
}
