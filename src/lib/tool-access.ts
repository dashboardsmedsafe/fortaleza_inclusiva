import { NextResponse } from 'next/server'
import { admin } from '@/lib/supabaseAdmin'
import { resolveUserAndRole, type Role } from './auth-guard'
import { logAccess } from './accessLog'
import { isCidadeTravadaPorCookie } from './locationFilter'

/**
 * Controle de acesso a "ferramentas" (botões Tirar dúvida / Compartilhar,
 * e — desde 2026-09-25 — cada relatório/apresentação exportável do Painel
 * PPI) — ortogonal aos papéis de página (ver src/lib/page-access.ts, mesmo
 * padrão de cache/tabelas). Uma ferramenta é liberada por papel
 * (`role_tools`) ou por usuário específico (`user_tools`); as duas somam.
 * `admin` é hardcoded com acesso a tudo, igual ao `admin` de page-access.ts.
 * Schema: migrations/2026-09-15_add-tool-access.sql,
 * migrations/2026-09-25_add-report-tools.sql.
 */

export const ALL_TOOL_IDS = [
  'duvida', 'compartilhar',
  // Abrir o PPI Interativo a partir do header do Painel PPI — pedido do
  // usuário 2026-10-06: liberado por papel/usuário igual às demais
  // ferramentas, em vez de hardcoded "só admin" (ver app-client.tsx).
  'ppi-interativo',
  // Um id por documento exportável do Painel PPI (RelatorioDashboard.tsx e
  // as views que ele monta) — pedido do usuário 2026-09-25: cada relatório/
  // apresentação precisa poder ser escondido/liberado por papel
  // individualmente, não em bloco.
  'rel-ppi-ia', 'rel-ppi-apresentacao-ia', 'rel-ppaic-leitura-sondagem',
  // PDF editável do Painel PPAIC (rascunho por usuário em ppaic_rascunhos) — pedido 2026-10-08.
  'rel-ppaic-editavel',
  'rel-educacao', 'rel-apresentacao-educacao',
  'rel-materna', 'rel-revista-materna', 'rel-apresentacao-materna',
  'rel-infantil',
  // Variante "v2" de capa (sem selo/menções ao Pacto pelas Crianças, só
  // Piauí Primeira Infância) do mesmo documento acima — pedido do usuário
  // 2026-09-25. Mesmo gerador/rota (query `?capa=pi`), tool_id próprio pra
  // liberar por papel independente da v1. PPAIC fica de fora: a capa dele já
  // não cita "Pacto" (usa logo Governo do Piauí + UNDIME), não há variação.
  'rel-ppi-ia-pi', 'rel-ppi-apresentacao-ia-pi',
  'rel-educacao-pi', 'rel-apresentacao-educacao-pi',
  'rel-materna-pi', 'rel-revista-materna-pi', 'rel-apresentacao-materna-pi',
  'rel-infantil-pi',
  // Relatórios administrativos (só capa Primeira Infância, sem versão Pacto) — ver gerar-relatorio-saude-profissionais / -educacao-acompanhamento.
  'rel-saude-profissionais-pi', 'rel-educacao-acompanhamento-pi',
  // Uma ferramenta por relatório do Painel Assistência / PPAIC / Implantação (2026-11-11) — antes não tinham controle nenhum.
  // Assistência: o sufixo é a `key` do relatório em AssistenciaView.RELATORIOS (os "Outros relatórios") ou o id do documento do menu.
  'rel-assist-gestao', 'rel-assist-panorama-2526', 'rel-assist-panorama-executivo', 'rel-assist-panorama-municipal', 'rel-assist-familias',
  'rel-assist-cobertura', 'rel-assist-panorama-avancos', 'rel-assist-ranking', 'rel-assist-metas', 'rel-assist-gestantes',
  'rel-assist-cidades-sem-familia', 'rel-assist-cidades-sem-visitadora', 'rel-assist-profissionais-sem-vinculacao',
  'rel-assist-plano-visitas', 'rel-assist-plano-visitas-beneficiarios', 'rel-assist-visao-cidade',
  'rel-ppaic', 'rel-ppaic-boletim',
  'rel-implantacao-evolucao',
  // Ver o NOME das Educadoras Sociais (visitadoras) no painel/relatórios da Assistência (LGPD): sem ela os nomes viram pseudônimo estável.
  'ver-nomes-visitadoras',
] as const
export type ToolId = (typeof ALL_TOOL_IDS)[number]

const CACHE_TTL_MS = 60_000
let cache: { at: number; map: Map<string, string[]> } | null = null

async function loadRoleTools(): Promise<Map<string, string[]>> {
  if (cache && Date.now() - cache.at < CACHE_TTL_MS) return cache.map
  const { data } = await admin.from('role_tools').select('role_id, tool_id')
  const map = new Map<string, string[]>()
  for (const row of data ?? []) {
    const arr = map.get(row.role_id) ?? []
    arr.push(row.tool_id)
    map.set(row.role_id, arr)
  }
  cache = { at: Date.now(), map }
  return map
}

/** Invalida o cache — chamar depois de editar role_tools/user_tools via API. */
export function invalidateToolAccessCache() {
  cache = null
}

export async function getUserTools(userId: string, role: Role): Promise<string[]> {
  if (role === 'admin') return [...ALL_TOOL_IDS]

  const roleTools = await loadRoleTools()
  const mine = new Set(roleTools.get(role) ?? [])

  const { data } = await admin.from('user_tools').select('tool_id').eq('user_id', userId)
  for (const row of data ?? []) mine.add(row.tool_id)

  return [...mine]
}

const IS_DEV = process.env.NODE_ENV !== 'production' && !process.env.VERCEL // bypass de auth só em dev local, nunca na Vercel

/** Ferramentas liberadas a quem logou por cidade no ppi-cidades: relatório e apresentação do Painel PI + os relatórios de Saúde
 *  (profissionais e atendimentos) e Educação (acompanhamento do município) — todos só com capa PI e travados na cidade do cookie. */
const PPI_CIDADES_TOOLS: ToolId[] = ['rel-ppi-ia-pi', 'rel-ppi-apresentacao-ia-pi', 'rel-saude-profissionais-pi', 'rel-educacao-acompanhamento-pi']

/**
 * Exige que o usuário tenha a ferramenta `toolId` liberada (por papel ou por
 * usuário) — mesmo formato de retorno de `requirePageAccess`
 * (src/lib/page-access.ts), pra usar como 2º guard nas rotas de geração de
 * relatório/apresentação, depois do `requirePageAccess` de página. Em dev
 * local o guarda é ignorado, mesmo padrão dos outros guards do projeto.
 */
/** Mesma regra de requireToolAccess, mas devolve boolean (rota que só MUDA o conteúdo conforme a ferramenta, sem barrar). Dev local = true. */
export async function hasToolAccess(req: Request, toolId: ToolId): Promise<boolean> {
  if (IS_DEV) return true
  const token = req.headers.get('authorization')?.replace('Bearer ', '')
  if (!token) return false
  const user = await resolveUserAndRole(token)
  if (!user) return false
  return (await getUserTools(user.id, user.role)).includes(toolId)
}

export async function requireToolAccess(req: Request, toolId: ToolId): Promise<{ role: Role } | NextResponse> {
  if (IS_DEV) return { role: 'admin' }

  // ppi-cidades (login por cidade, sem conta): só os relatórios no modelo Primeira Infância, nunca o Pacto.
  if (PPI_CIDADES_TOOLS.includes(toolId) && isCidadeTravadaPorCookie(req)) {
    logAccess(req, `ferramenta:${toolId}`, { ferramenta: toolId, via: 'login-cidade' })
    return { role: 'admin' }
  }

  const token = req.headers.get('authorization')?.replace('Bearer ', '')
  if (!token) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })

  const user = await resolveUserAndRole(token)
  if (!user) return NextResponse.json({ error: 'Sessão inválida' }, { status: 401 })

  const tools = await getUserTools(user.id, user.role)
  if (!tools.includes(toolId)) {
    return NextResponse.json({ error: 'Acesso restrito' }, { status: 403 })
  }

  logAccess(req, `ferramenta:${toolId}`, { ferramenta: toolId })
  return { role: user.role }
}

/**
 * Ferramenta exigida pelas rotas de apresentação geral (gerar-apresentacao, gerar-pptx). Interativo/Apresentação da Mortalidade materna
 * usam o mesmo gerador só com `?topicos=mortalidade-materna` — nesse caso vale a ferramenta própria dela, não a do Painel Primeira Infância.
 */
export function toolApresentacaoPPI(sp: URLSearchParams): ToolId {
  const pi = sp.get('capa') === 'pi'
  if (sp.get('topicos') === 'mortalidade-materna') return pi ? 'rel-apresentacao-materna-pi' : 'rel-apresentacao-materna'
  return pi ? 'rel-ppi-apresentacao-ia-pi' : 'rel-ppi-apresentacao-ia'
}
