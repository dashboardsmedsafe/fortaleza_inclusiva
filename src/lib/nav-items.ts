import { Handshake, Sparkles, LayoutDashboard, MessagesSquare, FileBarChart2, GraduationCap, Network, HeartHandshake, HeartPulse, Building2, BookOpenCheck, Plug, Users, ShieldCheck, Globe, Megaphone, ListChecks, Database, MapPinned } from 'lucide-react'

export type View = 'chat' | 'dashboard' | 'report' | 'relatorio-dashboard' | 'ppi-v2' | 'pacto' | 'ppi-ao-vivo' | 'dashboard-educacao' | 'dashboard-assistencia' | 'dashboard-saude' | 'dashboard-implantacao' | 'dashboard-ppaic' | 'dashboard-apresentacao' | 'painel-aberto-ppaic' | 'painel-aberto-educacao' | 'painel-aberto-ppi' | 'integracoes-educacao' | 'comunidade' | 'minhas-duvidas' | 'mural' | 'intersetorial-analises' | 'controle-externo' | 'esus-dados' | 'fechamento-2026' | 'admin'

/** Seções da barra lateral, na ordem em que aparecem. Mural e Admin ficam fixos fora delas. */
export const SECOES_NAV = ['Análises', 'Painéis', 'Apresentações', 'Externos', 'Outros'] as const
export type SecaoNav = (typeof SECOES_NAV)[number]

/**
 * `label` = nome completo (usado no Painel Administrativo, no Mural e no contexto de dúvida — não mudar);
 * `labelCurto` = nome dentro da seção na barra lateral (sem o "Painel - " que a seção já diz).
 */
export const NAV_ITEMS: { id: View; label: string; labelCurto?: string; secao?: SecaoNav; icon: React.ElementType; adminOnly?: boolean }[] = [
  { id: 'chat', label: 'Chat - PPI', labelCurto: 'Chat - PPI', secao: 'Análises', icon: MessagesSquare },
  { id: 'dashboard', label: 'Quadro de Análise', labelCurto: 'Quadro de Análise', secao: 'Análises', icon: LayoutDashboard },
  { id: 'intersetorial-analises', label: 'Intersetorialidade', labelCurto: 'Intersetorialidade', secao: 'Análises', icon: Network },
  { id: 'controle-externo', label: 'PEPI', labelCurto: 'PEPI', secao: 'Análises', icon: ListChecks },
  { id: 'relatorio-dashboard', label: 'Painel - PPI', labelCurto: 'PPI Geral', secao: 'Painéis', icon: FileBarChart2 },
  { id: 'ppi-v2', label: 'Painel - Pacto', labelCurto: 'Pacto', secao: 'Painéis', icon: FileBarChart2 },
  { id: 'dashboard-educacao', label: 'Painel - Educação', labelCurto: 'Educação', secao: 'Painéis', icon: GraduationCap },
  { id: 'dashboard-assistencia', label: 'Painel - Assistência', labelCurto: 'Assistência', secao: 'Painéis', icon: HeartHandshake },
  { id: 'dashboard-saude', label: 'Painel - Saúde', labelCurto: 'Saúde', secao: 'Painéis', icon: HeartPulse },
  { id: 'dashboard-implantacao', label: 'Painel - Implantação', labelCurto: 'Implantação', secao: 'Painéis', icon: Building2 },
  { id: 'dashboard-ppaic', label: 'Painel - PPAIC', labelCurto: 'PPAIC', secao: 'Painéis', icon: BookOpenCheck },
  { id: 'fechamento-2026', label: 'Balanço 2026', labelCurto: 'Balanço 2026', secao: 'Apresentações', icon: Sparkles },
  { id: 'painel-aberto-ppaic', label: 'Painel Aberto - PPAIC', labelCurto: 'Aberto - PPAIC', secao: 'Externos', icon: Globe, adminOnly: true },
  { id: 'painel-aberto-educacao', label: 'Painel Cidades - Educação', labelCurto: 'Cidades - Educação', secao: 'Externos', icon: Globe, adminOnly: true },
  { id: 'painel-aberto-ppi', label: 'Painel Cidades - PPI Geral', labelCurto: 'Cidades - PPI Geral', secao: 'Externos', icon: Globe, adminOnly: true },
  { id: 'pacto', label: 'Painel - Pacto', labelCurto: 'Pacto', secao: 'Externos', icon: Handshake, adminOnly: true },
  { id: 'dashboard-apresentacao', label: 'Painel - Fortaleza Inclusiva', labelCurto: 'Fortaleza Inclusiva', secao: 'Outros', icon: MapPinned },
  { id: 'integracoes-educacao', label: 'Integrações - Educação', labelCurto: 'Integrações - Educação', secao: 'Outros', icon: Plug },
  { id: 'esus-dados', label: 'Dados ESUS', labelCurto: 'Dados ESUS', secao: 'Outros', icon: Database },
  { id: 'comunidade', label: 'Comunidade', labelCurto: 'Comunidade', secao: 'Outros', icon: Users },
    { id: 'mural', label: 'Mural de Atualizações', icon: Megaphone },
  { id: 'admin', label: 'Painel Administrativo', icon: ShieldCheck, adminOnly: true },
]

/** Todos os ids de página existentes — usado como default de "vê tudo" (admin) sem duplicar a lista. */
export const ALL_PAGE_IDS = NAV_ITEMS.map((item) => item.id)

/**
 * Filtra NAV_ITEMS pela lista de páginas que o papel do usuário pode ver.
 * A lista vem pronta de `/api/my-role` (campo `pages`), calculada a partir
 * de `role_pages` no servidor — ver src/lib/page-access.ts. Função pura,
 * sem acesso a banco, pra poder rodar em componente client (preview do
 * modal de papéis) sem puxar a service role key do Supabase.
 */
export function visibleNavItems(pages: string[], role?: string) {
  return NAV_ITEMS.filter((item) => {
    if (item.adminOnly) return role === 'admin'
    return pages.includes(item.id)
  })
}

/** Cor do ícone de cada item do menu (paleta do logo PPi, ciclo pela ordem de NAV_ITEMS) — usada na Sidebar e no selo do cabeçalho de cada painel. */
const CORES_LOGO = ['#F7B71B', '#F26B00', '#ED4DA3', '#9D4CB3', '#10956D']
const CICLO_COR = NAV_ITEMS.filter(i => i.id !== 'mural' && i.id !== 'admin' && i.id !== 'ppi-v2' && i.id !== 'pacto')
export const corNav = (id: string) => id === 'ppi-v2' ? CORES_LOGO[2] : id === 'pacto' ? '#5282C2' : CORES_LOGO[Math.max(0, CICLO_COR.findIndex(i => i.id === id)) % CORES_LOGO.length]
