/**
 * Hosts públicos (painéis sem login de app, ou com login próprio por
 * cidade) — hostname → rota raiz + id de página. Usado por
 * src/middleware.ts (rewrite de "/" pro painel certo) e por
 * src/lib/page-access.ts / src/lib/locationFilter.ts (saber que a
 * requisição veio por um desses hosts).
 *
 * Antes o middleware injetava um header (`x-public-dashboard`) na
 * requisição via `NextResponse.next({ request: { headers } })` pra essas
 * duas rotas conseguirem ler. Achado real 2026-09-16: nessa versão do
 * Next (16.2.6, aviso de depreciação "use proxy") isso quebra o roteamento
 * de TODA rota `/api/*` (virava 404, mesmo rotas sem nada a ver com esse
 * header) — bug/incompatibilidade da própria versão do Next com esse
 * padrão de rewrite de headers no middleware. Removido: o hostname já vem
 * de graça em `req.url`, não precisa reinjetar nada.
 */
export const PUBLIC_HOSTS: Record<string, { path: string; page: string }> = {
  'ppaic-dados.vercel.app': { path: '/publico-ppaic', page: 'dashboard-ppaic' },
  'ppi-educacao.vercel.app': { path: '/publico-educacao', page: 'dashboard-educacao' },
  'ppi-cidades.vercel.app': { path: '/publico-ppi', page: 'relatorio-dashboard' },
}

/** Páginas públicas com login por cidade (cookie assinado trava a cidade em toda query). */
export const PAGINAS_POR_CIDADE = ['dashboard-educacao', 'relatorio-dashboard']

/** Página pública correspondente ao hostname da requisição, ou null se não
 *  for nenhum dos hosts especiais. */
export function publicPageForRequest(req: Request): string | null {
  return PUBLIC_HOSTS[new URL(req.url).hostname]?.page ?? null
}
