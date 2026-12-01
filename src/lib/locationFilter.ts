/**
 * Filtros globais TERRITÓRIO e CIDADE (replicam os slicers do BI), mais GRE
 * (usado só pelo Dashboard PPAIC — end_cidade.gre_id → gre.id, partição de
 * cidades diferente de território, específica da Educação).
 *
 * Modelo: end_bairro.end_cidade_id → end_cidade.id; end_cidade.territorio_id → territorio.id.
 *   - CIDADE selecionada     → end_cidade.id = <cidade>
 *   - TERRITÓRIO selecionado → end_cidade.territorio_id = <territorio>
 *   - GRE selecionada        → end_cidade.gre_id = <gre>
 *   - Todos "Todos"          → sem condição extra
 *
 * Valores são inteiros validados (sem injeção de SQL).
 */

import { cidadeFromCookie } from './cidadeSession'
import { publicPageForRequest, PAGINAS_POR_CIDADE } from './publicHosts'

export interface LocationFilter {
  territorio?: number
  cidade?: number
  gre?: number
}

export function parseLocation(req: Request): LocationFilter {
  // Cookie do "Painel Cidades - Educação" (login público por cidade, ver
  // src/lib/cidadeSession.ts) — só trava a cidade quando a requisição veio
  // pelo host público (ppi-educacao.vercel.app, ver src/lib/publicHosts.ts):
  // é a única distinção que não depende de header nenhum, hostnames
  // diferentes nunca se confundem, isolamento garantido pelo próprio
  // navegador.
  //
  // ATENÇÃO — já existiu aqui um 2º critério pra dev local ("sem header
  // Authorization" = visitante anônimo do Painel Cidades), removido em
  // 2026-09-16 por causar vazamento real: `authFetch` NÃO manda
  // Authorization pra NINGUÉM em dev (nem sessão admin) — então um cookie
  // `pce_cidade` esquecido no navegador (de um teste de login por cidade)
  // travava TODOS OS OUTROS dashboards (Implantação, Assistência, etc.) na
  // mesma cidade, sem filtro nenhum selecionado na tela. Não existe sinal
  // confiável (header, path) pra distinguir "visitante do Painel Cidades" de
  // "sessão admin qualquer" em dev — qualquer heurística aqui volta a
  // vazar. Testar o travamento por cookie tem que ser em produção/preview
  // (hostname real), não em localhost.
  const publicPage = publicPageForRequest(req)
  if (publicPage && PAGINAS_POR_CIDADE.includes(publicPage)) {
    const locked = cidadeFromCookie(req)
    if (locked) return { cidade: locked }
  }

  const sp = new URL(req.url).searchParams
  const t = Number(sp.get('territorio'))
  const c = Number(sp.get('cidade'))
  const g = Number(sp.get('gre'))
  return {
    territorio: Number.isInteger(t) && t > 0 ? t : undefined,
    cidade:     Number.isInteger(c) && c > 0 ? c : undefined,
    gre:        Number.isInteger(g) && g > 0 ? g : undefined,
  }
}

export function hasFilter(loc: LocationFilter): boolean {
  return !!(loc.cidade || loc.territorio)
}

/**
 * true quando a localização desta requisição foi travada pelo cookie do
 * Painel Cidades - Educação (ppi-educacao.vercel.app) — nesse caso a
 * resposta depende do cookie, não só da URL (parseLocation ignora
 * `?cidade=` e usa o cookie). Rotas que ligam `CDN-Cache-Control` (cache
 * compartilhado na borda, por URL, entre QUALQUER visitante) têm que checar
 * isso e pular o cache de borda quando travado por cookie — senão uma
 * cidade poderia envenenar o cache da URL de outra cidade (2 cookies
 * diferentes podem, em tese, bater na mesma URL). Cache privado do
 * navegador (`Cache-Control` sem `s-maxage`/`CDN-Cache-Control`) continua
 * seguro nesse caso — é por visitante, não compartilhado.
 */
export function isCidadeTravadaPorCookie(req: Request): boolean {
  return PAGINAS_POR_CIDADE.includes(publicPageForRequest(req) ?? '') && cidadeFromCookie(req) !== null
}

/**
 * Headers de resposta pras rotas `*-metrics` com cache de borda (2026-09-21).
 * `CDN-Cache-Control` só entra quando a localização NÃO foi travada por
 * cookie — ver `isCidadeTravadaPorCookie`. `cdn` é o valor completo do
 * header (ex.: `'public, max-age=21600, stale-while-revalidate=64800'`).
 *
 * `Cache-Control` (sem s-maxage) governa só o cache PRIVADO do navegador de
 * cada visitante — achado real 2026-09-24: com `max-age=1800` (30min), um
 * usuário que já tinha aberto o painel antes de um deploy via dado antigo
 * por até 30min DEPOIS do deploy, mesmo com o cache de borda do Vercel já
 * resetado (esse é por deployment, não é o culpado — confirmado com
 * `x-vercel-cache`/teste em aba anônima). Reduzido pra 60s: ainda evita
 * refazer a mesma requisição ao trocar de aba e voltar rapidamente, mas sem
 * a janela de meia hora de dado visivelmente desatualizado logo após subir
 * um deploy.
 */
export function dataResponseHeaders(req: Request, cdn: string): Record<string, string> {
  const headers: Record<string, string> = { 'Cache-Control': 'public, max-age=60' }
  if (!isCidadeTravadaPorCookie(req)) headers['CDN-Cache-Control'] = cdn
  return headers
}

/** Fragmento para uma coluna que JÁ é um end_cidade_id (ex.: b.end_cidade_id). */
export function cityFilter(loc: LocationFilter, col: string): string {
  if (loc.cidade)     return ` AND ${col} = ${loc.cidade}`
  if (loc.territorio) return ` AND ${col} IN (SELECT id FROM end_cidade WHERE territorio_id = ${loc.territorio})`
  return ''
}

/** Fragmento para uma coluna que é um end_bairro_id (queries de família). */
export function bairroCityFilter(loc: LocationFilter, col: string): string {
  if (!hasFilter(loc)) return ''
  const inner = loc.cidade ? `id = ${loc.cidade}` : `territorio_id = ${loc.territorio}`
  return ` AND ${col} IN (SELECT id FROM end_bairro WHERE end_cidade_id IN (SELECT id FROM end_cidade WHERE ${inner}))`
}
