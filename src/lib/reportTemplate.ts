/**
 * Relatório Municipal/Estadual — Pactos pela Primeira Infância · Governo do Piauí.
 * Design institucional editorial: Bricolage Grotesque (display) + Plus Jakarta Sans (UI)
 * + Fraunces (serifada, momentos formais). Dados determinísticos (SQL) + narrativa da IA.
 */

import { PPI_MAP_GRAPH_SYMBOL } from './ppiMapGraphSvg'
import { THEME_PI_CSS, PAGINA_MARK, numerarPaginas } from './reportThemePi'
import { PAGINAR_JS } from './reportPaginarRuntime'
import { fmt, pct, esc } from './fmt'
import { BAR_FX_CSS, barRowFx } from './reportBarFx'

export interface ReportCorRow { label: string; total: number; pct: number; cls: string }
export interface ReportMesParto { mes: string; n: number; pct: number; badge: 'green' | 'yellow' | 'gray'; relevancia: string }
export interface ReportInfRow { grupo: string; obitos: number; evitaveis: number; pctEvit: number }
export interface ReportPesoRow { label: string; n: number; pct: number; badge: string; n12m: number; nMais12m: number }
export interface ReportBnccRow {
  avaliadas: number
  encamSaude: number; pctSaude: number
  encamAssist: number; pctAssist: number
}
export interface ReportEncamEsp { label: string; n: number; pct: number }
export interface ReportVacina { label: string; pct: number | null }
export interface ReportVacinaGrupo { titulo: string; items: ReportVacina[] }
export interface ReportRendaRow { label: string; n: number; pct: number; cls: string }
export interface ReportListItem { label: string; total: number; pct: number }
export interface ReportCarretinha {
  total: number
  comOculos: number
  totalOftalmologia: number
  pctOculos: number
  totalMunicipios: number
  porCarretinha: ReportListItem[]
  porEspecialidade: ReportListItem[]
  porCor: ReportListItem[]
  porIdade: ReportListItem[]
  porZona: ReportListItem[]
}

export interface ReportMatPorAno { ano: number; taxa: number; obitos: number }
export interface ReportMatPorCausaPorAno { ano: number; diretas: number; indiretas: number; total: number }
export interface ReportMatPorCausa {
  total: number
  diretas: number
  aborto: number
  hemorragia: number
  hipertensao: number
  infeccao: number
  indiretas: number
  aids: number
  circulatorio: number
  naoEspecificadas: number
}

/* ── IMPLANTAÇÃO ──────────────────────────────────────────────────────────
 * área = área de ATUAÇÃO (Saúde / Educação / Assistência Social) — NÃO confundir
 * com território (agregação geográfica). São dois recortes distintos.
 * Em relatório MUNICIPAL as queries já vêm filtradas pelo município (loc no /api),
 * e `solicitacoesPorTerritorio` fica vazio (só faz sentido no escopo estadual). */
export interface ReportImplAreaRow { area: string; total: number }
export interface ReportImplCidadeRow { cidade: string; total: number }
export interface ReportImplTerritorioRow { territorio: string; total: number }
export interface ReportImplantacao {
  profissionais: {
    porArea: { saude: number; educacao: number; assistencia: number; total: number }
    porCidade: { cidade: string; saude: number; educacao: number; assistencia: number; total: number }[]
  }
  unidades: {
    total: number
    porArea: { saude: number; educacao: number; assistencia: number }
    porCidade: ReportImplCidadeRow[]
  }
  solicitacoes: {
    total: number
    porArea: ReportImplAreaRow[]           // por área de atuação
    porTerritorio: ReportImplTerritorioRow[] // só preenchido no escopo estadual
  }
}

export interface ReportData {
  municipio: string
  escopo: 'municipal' | 'estadual'
  mesAno: string
  dataGeracao: string
  mesorregiao: string
  populacaoEst: string
  pop06Est: string
  criancasTotal: number
  faixa: { f03: number; f45: number; f6: number }
  zona: { urbana: number; rural: number; pctUrbana: number; pctRural: number }
  cor: ReportCorRow[]
  gestTotal: number
  gestAdolescentes: number
  gestPctAdolescentes: number
  gestAltoRisco: number
  mesesParto: ReportMesParto[]
  matBrasil: number | null
  matPiaui: number | null
  matMun: number | null
  matObitos: number
  matTendencia: 'up' | 'down' | 'neutral'
  matTendLabel: string
  matPorAno: ReportMatPorAno[]
  matAnoRecente: number | null
  matPorCausa: ReportMatPorCausa | null
  matPorCausaPorAno: ReportMatPorCausaPorAno[]
  obitosMaternos2026: { ordem: number; idade: string; municipio: string; causa: string; status: string }[]
  infBrasil: number | null
  infPiaui: number | null
  infMun: number | null
  infTable: ReportInfRow[]
  infPorAno: ReportMatPorAno[]
  infAnoRecente: number | null
  pesoDist: ReportPesoRow[]
  estaturaDist: { label: string; n: number; pct: number; n12m: number; nMais12m: number }[]
  cefalicoDist: { label: string; n: number; pct: number; n12m: number; nMais12m: number }[]
  braquialDist: { label: string; n: number; pct: number; n12m: number; nMais12m: number }[]
  estaturaComDados: number; estaturaPct: number
  imcN: number; imcPct: number
  cefalicoComDados: number; cefalicoPct: number
  braquialN: number
  matriculados: number; pctMatriculados: number; matUrbana: number; matRural: number
  naoMatriculados: number; pctNaoMatriculados: number; naoUrbana: number; naoRural: number
  bncc: ReportBnccRow | null
  encamEspecialidade: ReportEncamEsp[]
  vacinaGrupos: ReportVacinaGrupo[]
  vacAno: number | string
  monoTotal: number
  assistTotal: number
  bolsaFamilia: number
  acessoServicos: { label: string; n: number; pct: number; cls: string }[]
  renda: ReportRendaRow[]
  beneficios: { label: string; n: number; pct: number }[]
  insegQuestoes: { pergunta: string; sim: number; nao: number; pctSim: number; pctNao: number }[]
  insegGrave: number
  insegRural: number | null
  insegPct: number
  carretinha?: ReportCarretinha
  implantacao?: ReportImplantacao
  /* Novas seções socioeconômicas */

  // Caracterização da Criança (parecer 59)
  criancaCaracterizacao?: {
    totalCriancas: number
    rcn: { sim: number; nao: number; pctSim: number }
    paisRcn: { sim: number; nao: number; pctSim: number }
    laudo: { sim: number; nao: number; pctSim: number }
    problemaSaude: { sim: number; nao: number; pctSim: number }
    semCreche: { sim: number; nao: number; pctSim: number }
    semPreEscola: { sim: number; nao: number; pctSim: number }
    trabalhoInfantil: { sim: number; nao: number; pctSim: number }
  }

  // Caracterização da Gestante (parecer 58)
  gestanteCaracterizacao?: {
    totalGestantes: number
    faixaEtaria: { label: string; total: number; pct: number }[]
    preNatal: { sim: number; nao: number; pctSim: number }
    violencia: { sim: number; nao: number; pctSim: number }
  }

  // Etnias/Comunidades
  comunidades: { comunidade: string; total: number; pct: number }[]
  abastecimentoAgua: { escolha_id: number; opcao: string; familias: number }[]
  pctSemSaneamento: number
  familiasSemSaneamento: number
  indicadores: { id: number; label: string; dir: string; sim: number; total: number; pctSim: number; pctVuln: number; n: number }[]
  escolaridadeResponsaveis: { nivel: string; total: number; pct: number }[]
}

export interface ReportNarrative {
  resumoExecutivo?: string
  notas?: Record<string, string>
  insights: { titulo: string; texto: string }[]
  cartaBullets: string[]
}

/* ── helpers ─────────────────────────────────────────────────────────────── */
const dec = (n: number | null | undefined) =>
  n === null || n === undefined || Number.isNaN(n) ? '—' : n.toFixed(1).replace('.', ',')
const w = (n: number | null | undefined) => Math.max(0, Math.min(100, n ?? 0))

/* ── normalização escolaridade ────────────────────────────────────────── */
const ESCOL_LABELS: Record<string, string> = {
  ANALFABETO: 'Analfabeto',
  FUNDAMENTAL_I_INCOMPLETO: 'Fundamental I incompleto',
  FUNDAMENTAL_I_COMPLETO: 'Fundamental I completo',
  FUNDAMENTAL_II_INCOMPLETO: 'Fundamental II incompleto',
  FUNDAMENTAL_II_COMPLETO: 'Fundamental II completo',
  ENSINO_MEDIO_INCOMPLETO: 'Ensino médio incompleto',
  ENSINO_MEDIO_COMPLETO: 'Ensino médio completo',
  SUPERIOR_INCOMPLETO: 'Superior incompleto',
  SUPERIOR_COMPLETO: 'Superior completo',
  POS_GRADUACAO_INCOMPLETO: 'Pós-graduação incompleta',
  POS_GRADUACAO_COMPLETO: 'Pós-graduação completa',
  MESTRADO_INCOMPLETO: 'Mestrado incompleto',
  MESTRADO_COMPLETO: 'Mestrado completo',
  DOUTORADO_INCOMPLETO: 'Doutorado incompleto',
  DOUTORADO_COMPLETO: 'Doutorado completo',
}
const fmtEsc = (nivel: string) => {
  if (ESCOL_LABELS[nivel]) return ESCOL_LABELS[nivel]
  const s = nivel.replace(/_/g, ' ').toLowerCase().trim()
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : '—'
}

/* normaliza rótulos UPPER_CASE_UNDERSCORE para forma legível (ex.: COMUNIDADE_QUILOMBOLA → Comunidade quilombola) */
const fmtLabel = (v: string) => {
  const s = (v ?? '').replace(/_/g, ' ').toLowerCase().trim()
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : '—'
}

/* ── biblioteca de ícones (Lucide, traçados oficiais) ─────────────────────────
   Substitui emojis nativos por SVG vetorial: renderização nítida em PDF,
   estética consistente com o app (lucide-react) e sem variação por SO. */
const LUCIDE: Record<string, string> = {
  'triangle-alert': '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  'info': '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  'stethoscope': '<path d="M11 2v2"/><path d="M5 2v2"/><path d="M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1"/><path d="M8 15a6 6 0 0 0 12 0v-3"/><circle cx="20" cy="10" r="2"/>',
  'graduation-cap': '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
  'file-text': '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/>',
  'handshake': '<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/>',
  'siren': '<path d="M7 18v-6a5 5 0 1 1 10 0v6"/><path d="M5 21a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-1a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2z"/><path d="M21 12h1"/><path d="M18.5 4.5 18 5"/><path d="M2 12h1"/><path d="M12 2v1"/><path d="m4.929 4.929.707.707"/><path d="M12 12v6"/>',
  'laptop': '<path d="M18 5a2 2 0 0 1 2 2v8.526a2 2 0 0 0 .212.897l1.068 2.127a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45l1.068-2.127A2 2 0 0 0 4 15.526V7a2 2 0 0 1 2-2z"/><path d="M20.054 15.987H3.946"/>',
  'bar-chart': '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
  'calendar': '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
  'book-open': '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
  'clipboard-list': '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
  'target': '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  'map-pin': '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  'globe': '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  'building': '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>',
  'check': '<path d="M20 6 9 17l-5-5"/>',
  'trending-up': '<path d="M16 7h6v6"/><path d="m22 7-8.5 8.5-5-5L2 17"/>',
  'trending-down': '<path d="M16 17h6v-6"/><path d="m22 17-8.5-8.5-5 5L2 7"/>',
  'move-right': '<path d="M18 8l4 4-4 4"/><path d="M2 12h20"/>',
  'heart-pulse': '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"/>',
  'droplet': '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
  'biohazard': '<circle cx="12" cy="11.9" r="2"/><path d="M6.7 3.4c-.9 2.5 0 5.2 2.2 6.7C6.5 9 3.7 9.6 2 11.6"/><path d="m8.9 10.1 1.4.8"/><path d="M17.3 3.4c.9 2.5 0 5.2-2.2 6.7 2.4-1.2 5.2-.6 6.9 1.5"/><path d="m15.1 10.1-1.4.8"/><path d="M16.7 20.8c-2.6-.4-4.6-2.6-4.7-5.3-.2 2.6-2.1 4.8-4.7 5.2"/><path d="M12 13.9v1.6"/><path d="M13.5 5.4c-1-.2-2-.2-3 0"/><path d="M17 16.4c.7-.7 1.2-1.6 1.5-2.5"/><path d="M5.5 13.9c.3.9.8 1.8 1.5 2.5"/>',
  'activity': '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
}
/** Ícone em bloco (para chips/tiles). */
const icon = (name: string, size = 18, sw = 2) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" style="display:block">${LUCIDE[name] ?? ''}</svg>`
/** Ícone inline (alinhado ao texto corrido). */
const iic = (name: string, size = 14, sw = 2) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-2px;margin-right:6px;flex-shrink:0">${LUCIDE[name] ?? ''}</svg>`

const CAPA_ICON_SVG = `<img class="capa-logo-svg" src="/Logo%20Piau%C3%AD%20Primeira%20Inf%C3%A2ncia%202/PNG/PPI_Icone_Branco.png" alt="PPI" />`
const CAPA_ICON_SVG_COLOR = `<img class="capa-logo-svg" src="/Logo%20Piau%C3%AD%20Primeira%20Inf%C3%A2ncia%202/PNG/PPI_Icone.png" alt="PPI" />`

const STYLE = `
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --navy:#18406e; --navy2:#142d4d; --navy-deep:#0c2342; --navy-soft:#1d4a7e;
    --green:#10956d; --green2:#0b7757; --green-bg:#e6f4ee;
    --yellow:#f0a92e; --yellow-bg:#fdf4df; --gold:#caa24a;
    --purple:#9d4cb3; --purple2:#7c3a8f; --purple-bg:#f4ecf8; --pink:#ed4da3; --orange:#e8650a; --orange-bg:#fdeee2; --teal:#1f7a8c;
    --paper:#faf8f3; --ink:#14233c; --muted:#5d6b7e; --line:#e8e3d8; --line2:#efebe2;
    /* tokens internos de acabamento (CSS-only, sem impacto de paridade) */
    --radius-card:14px; --radius-sm:10px;
    --shadow-card:0 1px 2px rgba(20,35,60,.04), 0 8px 24px rgba(20,35,60,.06);
    --shadow-soft:0 1px 3px rgba(20,35,60,.05);
    --shadow-float:0 18px 40px rgba(12,35,66,.14);
  }
  body {
    font-family:'Plus Jakarta Sans',sans-serif; background:#d7dbe2; color:var(--ink);
    font-size:13px; line-height:1.6; -webkit-print-color-adjust:exact; print-color-adjust:exact;
    -webkit-font-smoothing:antialiased; text-rendering:optimizeLegibility;
    font-feature-settings:'kern' 1, 'liga' 1;
  }
  .page {
    width:210mm; height:297mm; margin:30px auto; background:var(--paper); border-radius:10px; overflow:hidden;
    box-shadow:0 1px 0 rgba(255,255,255,.6) inset, 0 10px 44px rgba(12,35,66,.16);
    position:relative;
  }
  @media screen { .page { animation: rise .5s cubic-bezier(.2,.7,.2,1) both; } }
  @keyframes rise { from { opacity:0; transform:translateY(14px); } to { opacity:1; transform:none; } }

  .brand-strip {
    height:5px;
    background:linear-gradient(90deg,var(--navy) 0 18%,var(--green) 18% 38%,var(--yellow) 38% 54%,var(--purple) 54% 70%,var(--pink) 70% 85%,var(--orange) 85% 100%);
  }

  /* ─── CAPA ─── */
  .capa {
    position:relative; overflow:hidden; min-height:1010px; padding:64px 60px 52px;
    display:flex; flex-direction:column; justify-content:space-between;
    background:
      radial-gradient(120% 80% at 82% 6%, rgba(31,122,140,.45) 0%, rgba(24,64,110,0) 46%),
      radial-gradient(90% 70% at 12% 96%, rgba(16,149,109,.34) 0%, rgba(24,64,110,0) 50%),
      linear-gradient(160deg, var(--navy-soft) 0%, var(--navy) 38%, var(--navy-deep) 100%);
    color:#fff;
  }
  .capa-grain { position:absolute; inset:0; opacity:.05; mix-blend-mode:overlay; pointer-events:none;
    background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"); }
  .capa-rings { position:absolute; inset:0; pointer-events:none; overflow:hidden; }
  .capa-rings::before, .capa-rings::after { content:''; position:absolute; border-radius:50%; }
  .capa-rings::before { top:-180px; right:-150px; width:560px; height:560px; border:1.5px solid rgba(255,255,255,.10);
    box-shadow:0 0 0 60px rgba(255,255,255,.04), 0 0 0 130px rgba(255,255,255,.03); }
  .capa-rings::after { bottom:-220px; left:-160px; width:480px; height:480px;
    background:radial-gradient(circle, rgba(240,169,46,.16) 0%, rgba(240,169,46,0) 70%); }
  .capa-grid { position:absolute; inset:0; opacity:.5; pointer-events:none;
    background-image:radial-gradient(rgba(255,255,255,.06) 1px, transparent 1px); background-size:26px 26px;
    -webkit-mask-image:linear-gradient(180deg, transparent, #000 30%, #000 70%, transparent);
            mask-image:linear-gradient(180deg, transparent, #000 30%, #000 70%, transparent); }

  .capa-top { position:relative; z-index:2; display:flex; justify-content:space-between; align-items:flex-start; }
  .capa-id { display:flex; align-items:center; gap:18px; }
  .capa-logo-svg { width:50px; height:auto; object-fit:contain; opacity:.95; }
  .capa-id .div { width:1px; height:42px; background:rgba(255,255,255,.22); }
  .capa-id strong { display:block; font-family:'Bricolage Grotesque',sans-serif; font-size:13px; font-weight:700; letter-spacing:.4px; }
  .capa-id span { color:rgba(255,255,255,.55); font-size:11px; }
  .capa-seal { text-align:right; border:1px solid rgba(255,255,255,.2); border-radius:8px; padding:9px 15px;
    background:rgba(255,255,255,.05); }
  .capa-seal b { display:block; font-size:10.5px; letter-spacing:1px; color:rgba(255,255,255,.85); text-transform:uppercase; font-weight:700; }
  .capa-seal span { font-size:10px; color:rgba(255,255,255,.5); }

  .capa-mid { position:relative; z-index:2; }
  .capa-eyebrow { display:inline-flex; align-items:center; gap:12px; margin-bottom:26px; }
  .capa-eyebrow .ln { width:44px; height:2px; background:var(--yellow); border-radius:2px;
    box-shadow:0 0 14px rgba(240,169,46,.6); }
  .capa-eyebrow span { color:var(--yellow); font-size:11.5px; font-weight:700; letter-spacing:3.4px; text-transform:uppercase; }
  .capa h1 { font-family:'Bricolage Grotesque',sans-serif; font-weight:800; line-height:1.02; letter-spacing:-1px; }
  .capa h1 .pre { display:block; font-size:24px; font-weight:600; color:rgba(255,255,255,.62); letter-spacing:.2px; margin-bottom:4px; }
  .capa h1 .name { display:block; font-size:62px; color:var(--yellow); letter-spacing:-1.6px;
    text-shadow:0 2px 20px rgba(240,169,46,.22); }
  .capa-lead { font-family:'Fraunces',serif; font-size:18px; font-style:italic; color:rgba(255,255,255,.82);
    max-width:560px; margin:24px 0 42px; line-height:1.55; }
  .capa-meta { display:flex; border:1px solid rgba(255,255,255,.16); border-radius:14px; overflow:hidden; max-width:none; /* até a margem direita da capa (pedido 2026-11-05) */
    background:rgba(255,255,255,.05); backdrop-filter:blur(2px); box-shadow:0 8px 30px rgba(8,25,48,.28); }
  .capa-meta-item { flex:1; padding:17px 22px; border-right:1px solid rgba(255,255,255,.12); position:relative; }
  .capa-meta-item::before { content:''; position:absolute; top:17px; left:0; width:2px; height:12px; background:var(--yellow); opacity:0; }
  .capa-meta-item:first-child::before { opacity:.85; }
  .capa-meta-item:last-child { border-right:none; }
  .capa-meta-item label { display:block; color:rgba(255,255,255,.52); font-size:9.5px; letter-spacing:1.5px; text-transform:uppercase; font-weight:700; margin-bottom:6px; }
  .capa-meta-item span { font-size:14px; font-weight:600; letter-spacing:.2px; }
  /* capa do relatório MENSAL: acento verde (o completo é amarelo) + eyebrow em selo */
  .capa-mensal .capa-eyebrow .ln { background:#5fd4a8; }
  .capa-mensal .capa-eyebrow span:last-child { color:#0b2a46; background:#5fd4a8; border-radius:999px; padding:5px 14px; font-weight:800; }
  .capa-mensal h1 .name { color:#5fd4a8; }
  .capa-mensal .capa-meta-item::before { background:#5fd4a8; }

  .capa-bottom { position:relative; z-index:2; display:flex; justify-content:space-between; align-items:flex-end; }
  .capa-wordmark { font-family:'Bricolage Grotesque',sans-serif; font-size:15px; font-weight:700; color:rgba(255,255,255,.5); letter-spacing:.3px; }
  .capa-bottom .r { text-align:right; }
  .capa-chip { display:inline-block; color:#fff; background:linear-gradient(135deg,var(--green),var(--green2)); border-radius:8px; padding:9px 17px; font-size:12px; font-weight:700; margin-bottom:8px; letter-spacing:.2px;
    box-shadow:0 6px 18px rgba(11,119,87,.4); }
  .capa-url { display:block; color:rgba(255,255,255,.4); font-size:10.5px; }

  /* ─── PAGE CHROME ─── */
  .page-topbar { background:var(--navy-deep); padding:11px 56px; display:flex; justify-content:space-between; align-items:center; }
  .page-topbar .l { display:flex; align-items:center; gap:9px; color:rgba(255,255,255,.62); font-size:10px; font-weight:600; letter-spacing:1.2px; text-transform:uppercase; }
  .page-topbar .l::before { content:''; width:14px; height:14px; border-radius:4px;
    background:linear-gradient(135deg,var(--green),var(--yellow)); }
  .page-topbar .r { color:rgba(255,255,255,.42); font-size:10px; font-weight:600; letter-spacing:1px; text-transform:uppercase; }
  .page-footer { background:var(--navy-deep); padding:15px 56px; display:flex; justify-content:space-between; align-items:center; }
  .page-footer span { color:rgba(255,255,255,.45); font-size:10.5px; letter-spacing:.3px; }
  .page-footer .right { color:rgba(255,255,255,.32); font-size:10.5px; }

  /* ─── SECTION HEADER (navy autoritário + cor-acento) ─── */
  .sec { position:relative; background:linear-gradient(100deg, var(--navy) 0%, var(--navy2) 100%);
    padding:24px 56px 22px; display:flex; align-items:center; gap:20px; border-top:3px solid var(--ac); overflow:hidden; }
  .sec::after { content:''; position:absolute; right:-40px; top:-40px; width:150px; height:150px; border-radius:50%;
    background:var(--ac); opacity:.10; }
  .sec-num { position:relative; z-index:1; flex-shrink:0; width:46px; height:46px; border-radius:50%;
    display:flex; align-items:center; justify-content:center; border:1.5px solid var(--ac);
    font-family:'Bricolage Grotesque',sans-serif; font-size:18px; font-weight:800; color:var(--ac);
    background:rgba(255,255,255,.04); box-shadow:0 0 0 5px rgba(255,255,255,.03), inset 0 0 14px rgba(255,255,255,.05); }
  .sec-tx { position:relative; z-index:1; }
  .sec-kicker { display:block; color:var(--ac); font-size:10px; font-weight:800; letter-spacing:2.6px; text-transform:uppercase; margin-bottom:4px; }
  .sec h2 { font-family:'Bricolage Grotesque',sans-serif; color:#fff; font-size:19px; font-weight:700; line-height:1.2; letter-spacing:-.2px; }
  .sec p { color:rgba(255,255,255,.64); font-size:11.5px; margin-top:3px; }
  ${THEME_PI_CSS}

  .section-body { padding:32px 56px; }

  /* ─── PANORAMA / LEAD ─── */
  .lead { font-family:'Fraunces',serif; font-size:16.5px; line-height:1.62; color:#2a3a52; margin-bottom:26px; }
  .lead::first-letter { font-weight:600; font-size:56px; line-height:.8; float:left; margin:6px 14px 0 0; color:var(--green2); font-family:'Fraunces',serif; }
  .destaque-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:14px; }
  .destaque { background:#fff; border:1px solid var(--line); border-radius:var(--radius-card); padding:19px 19px 17px; position:relative; overflow:hidden;
    box-shadow:var(--shadow-card); }
  .destaque::before { content:''; position:absolute; top:0; left:0; right:0; height:3px; background:var(--ac,var(--green)); }
  .destaque .k { font-size:9.5px; font-weight:700; letter-spacing:1.1px; text-transform:uppercase; color:var(--muted); margin-bottom:10px; min-height:24px; }
  .destaque .v { font-family:'Bricolage Grotesque',sans-serif; font-size:32px; font-weight:800; color:var(--ink); line-height:1; letter-spacing:-.6px; font-variant-numeric:tabular-nums; }
  .destaque .c { font-size:10.5px; color:var(--muted); margin-top:6px; }

  /* ─── MUNICÍPIO / SUBSECTION ─── */
  .subsection-title { font-family:'Bricolage Grotesque',sans-serif; font-size:13.5px; font-weight:700; color:var(--navy);
    margin-bottom:15px; display:flex; align-items:center; gap:11px; letter-spacing:-.1px; }
  .subsection-title::before { content:''; width:16px; height:3px; border-radius:2px; background:linear-gradient(90deg,var(--green),var(--green2)); }
  .subsection-title::after { content:''; flex:1; height:1px; background:linear-gradient(90deg,var(--line),transparent); }

  /* ─── STAT CARDS ─── */
  .stat-grid { display:grid; gap:14px; margin-bottom:26px; }
  .stat-grid.cols-4 { grid-template-columns:repeat(4,1fr); }
  .stat-grid.cols-3 { grid-template-columns:repeat(3,1fr); }
  .stat-grid.cols-2 { grid-template-columns:repeat(2,1fr); }
  .stat-card { background:#fff; border:1px solid var(--line); border-radius:var(--radius-card); padding:18px 20px 17px; position:relative; overflow:hidden;
    box-shadow:var(--shadow-card); }
  .stat-card::after { content:''; position:absolute; top:15px; bottom:15px; left:0; width:4px; background:var(--green); border-radius:0 3px 3px 0; }
  .stat-card.c-navy::after { background:var(--navy); }
  .stat-card.c-yellow::after { background:var(--yellow); }
  .stat-card.c-purple::after { background:var(--purple); }
  .stat-card.c-orange::after { background:var(--orange); }
  .stat-card.c-pink::after { background:var(--pink); }
  .stat-card label { display:block; font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:.9px; color:var(--muted); margin-bottom:9px; padding-left:13px; }
  .stat-card .value { font-family:'Bricolage Grotesque',sans-serif; font-size:33px; font-weight:800; color:var(--ink); line-height:1; padding-left:13px; letter-spacing:-.6px; font-variant-numeric:tabular-nums; }
  .stat-card .sub { font-size:11.5px; color:var(--muted); margin-top:6px; padding-left:13px; }
  .stat-card .trend { display:inline-flex; align-items:center; gap:4px; font-size:10.5px; font-weight:700; margin-top:9px; margin-left:12px; padding:3px 9px; border-radius:100px; }
  .trend.up { background:#dcf3e8; color:#0a6640; } .trend.down { background:#fbe2e2; color:#9a1b1b; } .trend.neutral { background:var(--yellow-bg); color:#8a5a00; }
  /* Card de total: faixa colorida no TOPO, conteúdo centralizado, largura contida */
  .total-wrap { display:flex; justify-content:center; margin-bottom:20px; }
  .stat-card.top-accent { text-align:center; padding:22px 28px 18px; min-width:260px; max-width:320px; box-shadow:var(--shadow-card); }
  .stat-card.top-accent::after { top:0; left:0; right:0; bottom:auto; width:auto; height:4px; border-radius:0 0 3px 3px; }
  .stat-card.top-accent label, .stat-card.top-accent .value, .stat-card.top-accent .sub { padding-left:0; }

  /* ─── TABLES ─── */
  .table-wrap { border-radius:var(--radius-card); overflow:hidden; border:1px solid var(--line); margin-bottom:24px; box-shadow:var(--shadow-card); }
  table { width:100%; border-collapse:collapse; background:#fff; }
  table thead tr { background:linear-gradient(100deg,var(--navy) 0%,var(--navy2) 100%); }
  table thead th { color:#fff; font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:1px; padding:13px 18px; text-align:left; }
  table tbody tr:nth-child(even) { background:#f7f5ef; }
  table tbody tr { transition:background .12s; }
  table tbody td { padding:11px 18px; font-size:12.5px; color:var(--ink); border-bottom:1px solid var(--line2); }
  table tbody tr:last-child td { border-bottom:none; }
  table tbody td.num { font-family:'Bricolage Grotesque',sans-serif; font-weight:700; color:var(--navy); font-size:14px; font-variant-numeric:tabular-nums; }
  .badge { display:inline-block; padding:3px 11px; border-radius:100px; font-size:10.5px; font-weight:700; letter-spacing:.2px; }
  .badge-green { background:#dcf3e8; color:#0a6640; } .badge-red { background:#fbe2e2; color:#9a1b1b; }
  .badge-yellow { background:var(--yellow-bg); color:#8a5a00; } .badge-gray { background:#e9e5db; color:#5a5448; } .badge-purple { background:var(--purple-bg); color:#6d2e8a; }

  /* ─── BAR CHART ─── */
  .bar-chart { margin-bottom:24px; }
  .bar-row { display:flex; align-items:center; gap:10px; margin-bottom:10px; }
  .bar-label { width:140px; font-size:11.5px; font-weight:600; color:var(--muted); text-align:right; flex-shrink:0; }
  .bar-track { flex:1; height:14px; background:#ece8df; border-radius:100px; overflow:hidden; box-shadow:inset 0 1px 2px rgba(20,35,60,.06); }
  .bar-fill { height:100%; border-radius:100px; background:var(--green); box-shadow:inset 0 -1px 0 rgba(0,0,0,.08), inset 0 1px 0 rgba(255,255,255,.18); }
  .bar-fill.c-navy { background:var(--navy); } .bar-fill.c-yellow { background:var(--yellow); }
  .bar-fill.c-purple { background:var(--purple); } .bar-fill.c-orange { background:var(--orange); } .bar-fill.c-pink { background:var(--pink); }
  .bar-pct { flex-shrink:0; font-family:'Bricolage Grotesque',sans-serif; font-size:11px; font-weight:700; color:var(--muted); width:44px; text-align:right; }
  .bar-value { width:52px; font-family:'Bricolage Grotesque',sans-serif; font-size:13px; font-weight:700; color:var(--ink); flex-shrink:0; }
${BAR_FX_CSS}

  /* ─── COMPARATIVO ─── */
  .comparativo { display:grid; grid-template-columns:1fr 1fr 1fr; gap:14px; margin-bottom:24px; }
  .comparativo.comparativo-2 { grid-template-columns:1fr 1fr; }
  .comp-card { border-radius:var(--radius-card); padding:22px 16px 18px; text-align:center; border:1px solid; position:relative; overflow:hidden; box-shadow:var(--shadow-soft); }
  .comp-card::before { content:''; position:absolute; top:0; left:0; right:0; height:3px; background:currentColor; opacity:.5; }
  .comp-card.brasil { background:#eef3fb; border-color:#cdd9f0; color:var(--navy); } .comp-card.piaui { background:var(--green-bg); border-color:#aeddcd; color:var(--green2); } .comp-card.mun { background:var(--yellow-bg); border-color:#f1d695; color:#9a6a00; }
  .comp-card .local { font-size:10.5px; font-weight:700; text-transform:uppercase; letter-spacing:1px; margin-bottom:9px; color:var(--muted); }
  .comp-card .taxa { font-family:'Bricolage Grotesque',sans-serif; font-size:38px; font-weight:800; line-height:1; margin-bottom:5px; letter-spacing:-1px; font-variant-numeric:tabular-nums; }
  .comp-card.brasil .taxa { color:var(--navy); } .comp-card.piaui .taxa { color:var(--green2); } .comp-card.mun .taxa { color:#9a6a00; }
  .comp-card .unidade { font-size:10px; color:var(--muted); }

  /* ─── ALERTS (editorial: cartão claro, régua de acento, tile de ícone tonal) ─── */
  .alerta { background:#fff; border:1px solid var(--line); border-left:4px solid var(--ac,var(--navy)); border-radius:var(--radius-sm);
    padding:16px 20px; margin-bottom:16px; display:flex; gap:15px; align-items:flex-start;
    box-shadow:var(--shadow-soft); }
  .alerta .alerta-icon { flex-shrink:0; width:36px; height:36px; border-radius:10px; display:flex; align-items:center; justify-content:center; }
  .alerta.vermelho { --ac:#d04141; } .alerta.vermelho .alerta-icon { background:#fbe9e9; color:#c12d2d; }
  .alerta.amarelo  { --ac:var(--yellow); } .alerta.amarelo .alerta-icon { background:var(--yellow-bg); color:#b9791a; }
  .alerta.verde    { --ac:var(--green); } .alerta.verde .alerta-icon { background:var(--green-bg); color:var(--green2); }
  .alerta.azul     { --ac:var(--navy); } .alerta.azul .alerta-icon { background:#eef3fa; color:var(--navy); }
  .alerta.azul ul { font-size:11.5px; color:var(--muted); line-height:1.55; }
  .alerta.azul li { margin-bottom:3px; }
  .alerta h4 { font-size:12.5px; font-weight:700; margin-bottom:4px; color:var(--ink); letter-spacing:-.1px; }
  .alerta.vermelho h4 { color:#9a1b1b; } .alerta.amarelo h4 { color:#8a5a00; } .alerta.verde h4 { color:var(--green2); } .alerta.azul h4 { color:var(--navy); }
  .alerta p { font-size:11.5px; color:var(--muted); line-height:1.55; }

  /* ─── VACCINE CARDS ─── */
  .vacina-grupo { margin-bottom:20px; }
  .vacina-grupo-titulo { font-family:'Bricolage Grotesque',sans-serif; font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:1.4px; color:var(--navy); margin-bottom:10px; padding-bottom:6px; border-bottom:2px solid var(--line); }
  .vacina-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:10px; }
  .vacina-card { border-radius:var(--radius-sm); padding:15px 15px 13px; display:flex; flex-direction:column; gap:9px; position:relative; overflow:hidden;
    box-shadow:0 6px 16px rgba(20,35,60,.1); }
  .vacina-card::after { content:''; position:absolute; inset:0; background:linear-gradient(160deg,rgba(255,255,255,.14),rgba(255,255,255,0) 55%); pointer-events:none; }
  .vacina-card.verde { background:#10956d; } .vacina-card.laranja { background:#e8650a; }
  .vacina-card label { font-size:10.5px; font-weight:600; color:rgba(255,255,255,.88); line-height:1.3; position:relative; z-index:1; }
  .vacina-pct { font-family:'Bricolage Grotesque',sans-serif; font-size:22px; font-weight:800; color:#fff; line-height:1; position:relative; z-index:1; letter-spacing:-.4px; font-variant-numeric:tabular-nums; }
  .vacina-pct small { font-size:10px; font-weight:400; color:rgba(255,255,255,.65); margin-left:2px; }
  .vacina-progress { height:5px; background:rgba(255,255,255,.25); border-radius:100px; overflow:hidden; position:relative; z-index:1; }
  .vacina-progress .fill { height:100%; border-radius:100px; background:rgba(255,255,255,.75); }
  .vacina-legenda { display:flex; gap:18px; margin-bottom:14px; }
  .vacina-legenda span { display:flex; align-items:center; gap:7px; font-size:11px; font-weight:600; color:var(--muted); }
  .vacina-legenda .dot { width:11px; height:11px; border-radius:50%; flex-shrink:0; }

  /* ─── INSIGHTS ─── */
  .insight-card { border-radius:var(--radius-card); padding:19px 23px; margin-bottom:14px; display:flex; gap:17px; align-items:flex-start;
    background:linear-gradient(100deg,var(--navy) 0%,var(--navy2) 100%); position:relative; overflow:hidden;
    box-shadow:0 8px 24px rgba(12,35,66,.16); }
  .insight-card::before { content:''; position:absolute; right:-24px; top:-24px; width:96px; height:96px; border-radius:50%; background:rgba(240,169,46,.12); }
  .insight-card::after { content:''; position:absolute; left:0; top:0; bottom:0; width:3px; background:linear-gradient(180deg,var(--green),var(--yellow)); opacity:.7; }
  .insight-num { width:34px; height:34px; background:var(--green); border-radius:9px; display:flex; align-items:center; justify-content:center;
    font-family:'Bricolage Grotesque',sans-serif; font-size:16px; font-weight:800; color:#fff; flex-shrink:0; box-shadow:0 6px 16px rgba(16,149,109,.4); }
  .insight-card h4 { color:#fff; font-size:13.5px; font-weight:700; margin-bottom:5px; letter-spacing:-.1px; }
  .insight-card p { color:rgba(255,255,255,.76); font-size:11.5px; line-height:1.58; }

  /* ─── CARTA (formal, serifada) ─── */
  .carta { background:linear-gradient(150deg,var(--navy) 0%,var(--navy-deep) 100%); border-radius:var(--radius-card); padding:28px 34px; margin-bottom:16px; position:relative; overflow:hidden; box-shadow:0 14px 34px rgba(12,35,66,.2); }
  .carta-accent { position:absolute; top:0; left:0; width:5px; height:100%; background:linear-gradient(180deg,var(--green),var(--yellow),var(--pink)); }
  .carta::before { content:'\\201C'; position:absolute; top:6px; right:30px; font-family:'Fraunces',serif; font-size:140px; color:rgba(255,255,255,.06); line-height:1; }
  .carta h3 { font-family:'Fraunces',serif; color:#fff; font-size:22px; font-weight:600; margin-bottom:5px; letter-spacing:.2px; }
  .carta .sub-carta { color:rgba(255,255,255,.55); font-size:12px; margin-bottom:22px; }
  .carta-lista { list-style:none; }
  .carta-lista li { font-family:'Fraunces',serif; color:rgba(255,255,255,.9); font-size:13px; line-height:1.45; padding:8px 0;
    border-bottom:1px solid rgba(255,255,255,.09); display:flex; gap:12px; align-items:flex-start; }
  .carta-lista li::before { content:'→'; color:var(--yellow); font-family:'Plus Jakarta Sans',sans-serif; font-weight:700; flex-shrink:0; margin-top:2px; }
  .carta-lista li:last-child { border-bottom:none; }
  .carta-assinatura { margin-top:22px; padding-top:18px; border-top:1px solid rgba(255,255,255,.14); display:flex; align-items:center; gap:15px; }
  .carta-assinatura .avatar { width:46px; height:46px; background:var(--green); border-radius:50%; display:flex; align-items:center; justify-content:center; color:#fff; font-weight:800; font-size:16px; flex-shrink:0; }
  .carta-assinatura strong { display:block; color:#fff; font-size:14px; } .carta-assinatura span { color:rgba(255,255,255,.55); font-size:11.5px; }

  /* ─── FONTES ─── */
  .fontes-box { background:#fff; border-radius:13px; padding:14px 20px; margin-top:12px; border:1px solid var(--line); }
  .fontes-box h4 { font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:1.2px; color:var(--muted); margin-bottom:9px; }
  .fontes-box ul { list-style:none; }
  .fontes-box ul li { font-size:11px; color:var(--muted); padding:4px 0; border-bottom:1px dashed var(--line); display:flex; gap:10px; }
  .fontes-box ul li:last-child { border-bottom:none; }
  .fontes-box ul li strong { color:var(--ink); min-width:170px; }

  .note { font-size:11px; color:var(--muted); background:#f4f1ea; border-radius:8px; padding:10px 14px; margin-top:10px; font-style:italic; border-left:3px solid var(--line); }

  .context-card { display:flex; gap:13px; align-items:flex-start; background:#fff;
    border:1px solid var(--line); border-left:3px solid var(--orange); border-radius:11px; padding:15px 18px;
    box-shadow:0 1px 4px rgba(20,35,60,.04); }
  .context-card .ic { flex-shrink:0; width:32px; height:32px; border-radius:9px; background:var(--orange-bg); color:var(--orange);
    display:inline-flex; align-items:center; justify-content:center; }
  .context-card p { font-size:12px; line-height:1.6; color:#3a4658; text-align:justify; margin:0; }

  .warn-card { display:flex; gap:10px; align-items:flex-start; background:#fff;
    border:1px solid var(--line); border-left:3px solid var(--yellow); border-radius:10px; padding:11px 15px; margin-top:12px; }
  .warn-card .ic { flex-shrink:0; color:#b9791a; margin-top:1px; }
  .warn-card p { font-size:11px; line-height:1.5; color:#7a5a10; margin:0; }

  /* ─── APONTAMENTO DA IA ─── */
  .ia-note { display:flex; gap:14px; align-items:flex-start; margin-top:20px;
    background:linear-gradient(100deg, #f3f7fb 0%, #eef4ef 100%);
    border:1px solid #dbe6dd; border-left:4px solid var(--gold); border-radius:var(--radius-sm); padding:15px 18px; box-shadow:var(--shadow-soft); }
  .ia-note .tag { flex-shrink:0; display:inline-flex; align-items:center; gap:5px; background:var(--navy); color:#fff;
    font-size:9px; font-weight:800; letter-spacing:1px; text-transform:uppercase; padding:5px 9px; border-radius:7px; }
  .ia-note .tag svg { width:11px; height:11px; }
  .ia-note p { font-size:11.5px; line-height:1.55; color:#2a3a52; }
  .ia-note p b { color:var(--green2); font-weight:700; }

  /* ─── ALERTA CRÍTICO ─── */
  .alerta-critico { background:linear-gradient(135deg,#7c1d1d,#9a1f1f); border-radius:14px; padding:24px 28px; margin-top:10px; position:relative; overflow:hidden; box-shadow:0 12px 30px rgba(122,29,29,.28); }
  .alerta-critico::after { content:''; position:absolute; right:-30px; bottom:-30px; width:140px; height:140px; border-radius:50%; background:rgba(255,255,255,.06); }
  .alerta-critico-header { display:flex; align-items:center; gap:13px; margin-bottom:18px; position:relative; z-index:1; }
  .alerta-critico-header .icon { font-size:26px; }
  .alerta-critico h3 { font-family:'Bricolage Grotesque',sans-serif; color:#fff; font-size:16px; font-weight:800; }
  .alerta-critico .sub { color:rgba(255,255,255,.65); font-size:11px; }
  .alerta-critico-grid { display:grid; grid-template-columns:1fr 1fr 1fr; gap:13px; position:relative; z-index:1; }
  .alerta-num-box { background:rgba(255,255,255,.12); border-radius:10px; padding:16px 12px; text-align:center; }
  .alerta-num-box .big { font-family:'Bricolage Grotesque',sans-serif; font-size:31px; font-weight:800; color:#fff; line-height:1; letter-spacing:-.6px; font-variant-numeric:tabular-nums; }
  .alerta-num-box .lbl { color:rgba(255,255,255,.7); font-size:10.5px; margin-top:6px; line-height:1.4; }

  /* ─── EDIÇÃO INLINE DOS APONTAMENTOS ─── */
  body.ppi-editing [data-editable] { cursor:text; border-radius:5px; transition:background .15s, box-shadow .15s; }
  body.ppi-editing [data-editable]:not(:focus) { background:rgba(45,190,122,.07); box-shadow:0 0 0 1.5px rgba(45,190,122,.35); }
  body.ppi-editing [data-editable]:hover:not(:focus) { background:rgba(45,190,122,.13); }
  body.ppi-editing [data-editable]:focus { outline:none; background:#fff; box-shadow:0 0 0 2px #2DBE7A; }
  body.ppi-editing .carta [data-editable]:not(:focus) { background:rgba(255,255,255,.10); box-shadow:0 0 0 1.5px rgba(255,255,255,.35); }
  body.ppi-editing .carta [data-editable]:focus { background:rgba(255,255,255,.16); box-shadow:0 0 0 2px var(--yellow); }
  @media print { [data-editable] { background:transparent !important; box-shadow:none !important; outline:none !important; } }

  @page { size:210mm 297mm; margin:0; }
  /* Folha A4 fixa (210x297mm), igual ao relatório PPAIC: tela = PDF (mesmo layout compactado nas duas mídias).
     O corpo da seção encolhe e CORTA (overflow:hidden) no limite do rodapé: nada passa por cima do rodapé. */
  .page { display:flex; flex-direction:column; }
  .capa { flex:1 0 auto; min-height:0; }
  .section-body { flex:0 1 auto; min-height:0; overflow:hidden; }
  .page > .page-topbar, .page > .sec, .page > .brand-strip { flex-shrink:0; }
  /* .fill (revista): cresce e distribui os blocos para cobrir toda a folha A4 */
  .section-body.fill { flex:1 0 auto; display:flex; flex-direction:column; justify-content:space-between; }
  .page-footer { margin-top:auto; flex:0 0 auto; }
  .brand-strip + .page-footer { margin-top:0; }
  @media print {
    html, body { width:210mm; background:#fff; }
    .page { margin:0; border-radius:0; box-shadow:none; page-break-after:always; break-after:page; animation:none; }
    .page:last-child { page-break-after:auto; break-after:auto; }
  }

  /* ─── COMPACTAÇÃO (tela e impressão) ───
     Reduz o ritmo vertical no PDF para que cada seção caiba em uma única
     folha A4, evitando que o rodapé/apontamento vazem para uma página fantasma.
     Vale também na pré-visualização: a folha em tela é a do PDF. */
  .sec { padding:18px 56px 15px; }
  .section-body { padding:22px 56px 18px; }
  .stat-grid { margin-bottom:16px; }
  .subsection-title { margin-bottom:10px; }
  .table-wrap { margin-bottom:15px; }
  .bar-chart { margin-bottom:15px; }
  .bar-row { margin-bottom:8px; }
  .comparativo { margin-bottom:15px; }
  .alerta { margin-bottom:12px; padding:13px 19px; }
  .ia-note { margin-top:14px; padding:12px 17px; }
  .fontes-box { margin-top:10px; padding:12px 20px; }
  .context-card { padding:13px 18px; }
  .context-card p, .alerta p, .alerta.azul ul { line-height:1.5; }
  table tbody td { padding:9px 18px; }
  table thead th { padding:10px 18px; }

  /* Não quebrar blocos no meio quando houver transbordo residual */
  .table-wrap, .alerta, .ia-note, .fontes-box, .warn-card, .context-card,
  .comp-card, .stat-card, .bar-row, .vacina-card, .alerta-critico { break-inside:avoid; page-break-inside:avoid; }
`

/* ── gráfico de linha SVG (mortalidade por ano) ──────────────────────────── */
function lineChart(rows: ReportMatPorAno[], color: string, unidade: string): string {
  if (!rows.length) return ''
  const W = 666, H = 170, PL = 46, PR = 16, PT = 20, PB = 36
  const iW = W - PL - PR, iH = H - PT - PB
  const maxTaxa = Math.max(...rows.map(r => r.taxa), 1)
  const xOf = (i: number) => PL + (rows.length === 1 ? iW / 2 : i / (rows.length - 1) * iW)
  const yOf = (v: number) => PT + iH - (v / maxTaxa) * iH

  const pts = rows.map((r, i) => `${xOf(i)},${yOf(r.taxa)}`).join(' ')
  const area = `${PL},${PT + iH} ` + rows.map((r, i) => `${xOf(i)},${yOf(r.taxa)}`).join(' ') + ` ${xOf(rows.length - 1)},${PT + iH}`

  const labels = rows.map((r, i) => {
    const x = xOf(i), y = yOf(r.taxa)
    const isFirst = i === 0, isLast = i === rows.length - 1
    const anchor = isFirst ? 'start' : isLast ? 'end' : 'middle'
    const valueLabel = r.taxa > 0 ? `<text x="${x}" y="${y - 7}" text-anchor="${anchor}" font-size="9.5" font-weight="700" fill="${color}">${r.taxa.toFixed(1).replace('.', ',')}</text>` : ''
    return `
      <circle cx="${x}" cy="${y}" r="4" fill="${color}" />
      ${valueLabel}
      <text x="${x}" y="${H - 6}" text-anchor="${anchor}" font-size="10" fill="#5d6b7e">${r.ano}</text>`
  }).join('')

  const yLines = [0, 0.25, 0.5, 0.75, 1].map(f => {
    const v = maxTaxa * f, y = yOf(v)
    return `<line x1="${PL}" x2="${W - PR}" y1="${y}" y2="${y}" stroke="#e8e3d8" stroke-width="1" />
      <text x="${PL - 4}" y="${y + 3.5}" text-anchor="end" font-size="9" fill="#8a9ab0">${v.toFixed(0)}</text>`
  }).join('')

  return `<div style="margin-bottom:22px">
    <svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;display:block;overflow:visible">
      ${yLines}
      <polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
      <polygon points="${area}" fill="${color}" opacity="0.08"/>
      ${labels}
    </svg>
    <div style="text-align:center;font-size:10px;color:#8a9ab0;margin-top:2px">${unidade}</div>
  </div>`
}

/* ── gráfico de linha SVG com 2 séries (causas diretas vs indiretas) ─────── */
function lineChartCausas(rows: ReportMatPorCausaPorAno[]): string {
  if (!rows.length) return ''
  const COR_DIR = '#e8650a', COR_IND = '#10956d'
  const W = 666, H = 190, PL = 46, PR = 16, PT = 28, PB = 38
  const iW = W - PL - PR, iH = H - PT - PB
  const maxVal = Math.max(...rows.flatMap(r => [r.diretas, r.indiretas]), 1)
  const xOf = (i: number) => PL + (rows.length === 1 ? iW / 2 : i / (rows.length - 1) * iW)
  const yOf = (v: number) => PT + iH - (v / maxVal) * iH

  const serie = (key: 'diretas' | 'indiretas', color: string, dash: boolean) => {
    const pts = rows.map((r, i) => `${xOf(i)},${yOf(r[key])}`).join(' ')
    const nodes = rows.map((r, i) => {
      const x = xOf(i), y = yOf(r[key]), v = r[key]
      const isFirst = i === 0, isLast = i === rows.length - 1
      const anchor = isFirst ? 'start' : isLast ? 'end' : 'middle'
      const dy = key === 'diretas' ? -9 : 14
      const valueLabel = v > 0 ? `<text x="${x}" y="${y + dy}" text-anchor="${anchor}" font-size="9.5" font-weight="700" fill="${color}">${fmt(v)}</text>` : ''
      return `
        <circle cx="${x}" cy="${y}" r="4" fill="${color}" stroke="#fff" stroke-width="1.5">
          <title>${r.ano} · ${key === 'diretas' ? 'Diretas' : 'Indiretas'}: ${fmt(v)}</title>
        </circle>
        ${valueLabel}`
    }).join('')
    return `<polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"${dash ? ' stroke-dasharray="6,4"' : ''}/>${nodes}`
  }

  const xLabels = rows.map((r, i) => {
    const x = xOf(i)
    const isFirst = i === 0, isLast = i === rows.length - 1
    const anchor = isFirst ? 'start' : isLast ? 'end' : 'middle'
    return `<text x="${x}" y="${H - 22}" text-anchor="${anchor}" font-size="10" fill="#5d6b7e">${r.ano}</text>`
  }).join('')

  const yLines = [0, 0.25, 0.5, 0.75, 1].map(f => {
    const v = maxVal * f, y = yOf(v)
    return `<line x1="${PL}" x2="${W - PR}" y1="${y}" y2="${y}" stroke="#e8e3d8" stroke-width="1"/>
      <text x="${PL - 4}" y="${y + 3.5}" text-anchor="end" font-size="9" fill="#8a9ab0">${v.toFixed(0)}</text>`
  }).join('')

  const legend = `<div style="display:flex;justify-content:center;gap:22px;font-size:10.5px;color:#5d6b7e;margin-top:4px">
    <span style="display:inline-flex;align-items:center;gap:6px"><svg width="22" height="6" style="overflow:visible"><line x1="0" y1="3" x2="22" y2="3" stroke="${COR_DIR}" stroke-width="2.5"/></svg>Causas diretas</span>
    <span style="display:inline-flex;align-items:center;gap:6px"><svg width="22" height="6" style="overflow:visible"><line x1="0" y1="3" x2="22" y2="3" stroke="${COR_IND}" stroke-width="2.5" stroke-dasharray="6,4"/></svg>Causas indiretas</span>
  </div>`

  return `<div style="margin-bottom:22px">
    <svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;display:block;overflow:visible">
      ${yLines}
      ${serie('indiretas', COR_IND, true)}
      ${serie('diretas', COR_DIR, false)}
      ${xLabels}
    </svg>
    ${legend}
    <div style="text-align:center;font-size:10px;color:#8a9ab0;margin-top:2px">Nº de óbitos maternos por ano · Fonte: SIM/DATASUS</div>
  </div>`
}

/* ── gráfico de linha SVG genérico (label + value) ───────────────────────── */
/* opts.altura: altura do gráfico (padrão 120); opts.ampliar: eixo Y com folga em volta dos valores em vez de começar no zero — séries que variam pouco (ex.: 28 mil → 29 mil) deixam de ficar achatadas */
function lineChartLabels(rows: { label: string; value: number }[], color: string, unidade: string, opts: { altura?: number; ampliar?: boolean } = {}): string {
  if (!rows.length) return ''
  const W = 666, H = opts.altura ?? 120, PL = 52, PR = 22, PT = 28, PB = 36
  const iW = W - PL - PR, iH = H - PT - PB
  const hi = Math.max(...rows.map(r => r.value), 1), lo = Math.min(...rows.map(r => r.value))
  const folga = (hi - lo) || hi * 0.1
  const minVal = opts.ampliar ? Math.max(0, lo - folga * 1.2) : 0
  const maxVal = opts.ampliar ? hi + folga * 0.35 : hi
  const xOf = (i: number) => PL + (rows.length === 1 ? iW / 2 : i / (rows.length - 1) * iW)
  const yOf = (v: number) => PT + iH - ((v - minVal) / (maxVal - minVal)) * iH

  const pts = rows.map((r, i) => `${xOf(i)},${yOf(r.value)}`).join(' ')
  const area = `${xOf(0)},${PT + iH} ` + rows.map((r, i) => `${xOf(i)},${yOf(r.value)}`).join(' ') + ` ${xOf(rows.length - 1)},${PT + iH}`

  const dotRadius = rows.length <= 6 ? 5 : 4

  const nodes = rows.map((r, i) => {
    const x = xOf(i), y = yOf(r.value)
    const isFirst = i === 0, isLast = i === rows.length - 1
    const anchor = isFirst ? 'start' : isLast ? 'end' : 'middle'
    const lines = r.label.split('/') // "Janeiro/2025" → duas linhas
    const labelLines = lines.map((l, li) =>
      `<tspan x="${x}" dy="${li === 0 ? '0' : '13'}">${esc(l)}</tspan>`
    ).join('')
    return `
      <circle cx="${x}" cy="${y}" r="${dotRadius}" fill="${color}" stroke="#fff" stroke-width="1.5"/>
      <text x="${x}" y="${y - 10}" text-anchor="${anchor}" font-size="10" font-weight="800" fill="${color}">${fmt(r.value)}</text>
      <text x="${x}" y="${PT + iH + 14}" text-anchor="${anchor}" font-size="9.5" fill="#5d6b7e">${labelLines}</text>`
  }).join('')

  const yLines = [0, 0.5, 1].map(f => {
    const val = minVal + (maxVal - minVal) * f, v = Math.round(val), y = yOf(val)
    return `<line x1="${PL}" x2="${W - PR}" y1="${y}" y2="${y}" stroke="#e8e3d8" stroke-width="1" stroke-dasharray="${f === 0 || f === 1 ? 'none' : '4,3'}"/>
      <text x="${PL - 5}" y="${y + 4}" text-anchor="end" font-size="9" fill="#8a9ab0">${fmt(v)}</text>`
  }).join('')

  return `<div style="margin-bottom:18px">
    <svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;display:block;overflow:visible">
      ${yLines}
      <polygon points="${area}" fill="${color}" opacity="0.09"/>
      <polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
      ${nodes}
    </svg>
    <div style="text-align:center;font-size:10px;color:#8a9ab0;margin-top:2px">${esc(unidade)}</div>
  </div>`
}


function matCausaTable(c: ReportMatPorCausa | null, ano: number | null): string {
  if (!c || c.total <= 0) return ''
  // grupos com subitens indentados; só exibe linhas com valor > 0
  const grupos: { label: string; n: number; sub?: boolean }[] = [
    { label: 'Causas obstétricas diretas', n: c.diretas },
    { label: 'Aborto', n: c.aborto, sub: true },
    { label: 'Hemorragia', n: c.hemorragia, sub: true },
    { label: 'Hipertensão', n: c.hipertensao, sub: true },
    { label: 'Infecção puerperal', n: c.infeccao, sub: true },
    { label: 'Causas obstétricas indiretas', n: c.indiretas },
    { label: 'AIDS', n: c.aids, sub: true },
    { label: 'Doenças do aparelho circulatório', n: c.circulatorio, sub: true },
    { label: 'Causas não especificadas', n: c.naoEspecificadas },
  ].filter(r => r.n > 0)
  if (!grupos.length) return ''
  const rows = grupos.map(r => {
    const pctVal = c.total > 0 ? (r.n / c.total) * 100 : 0
    return `<tr><td style="${r.sub ? 'padding-left:26px;color:#5d6b7e' : 'font-weight:700'}">${esc(r.label)}</td><td>${fmt(r.n)}</td><td>${pct(pctVal)}</td></tr>`
  }).join('')
  return `<p class="subsection-title">Detalhamento por causa obstétrica${ano ? ` (${ano})` : ''}</p>
    <div class="table-wrap"><table><thead><tr><th>Causa</th><th>Óbitos</th><th>% do total de maternos</th></tr></thead><tbody>${rows}<tr><td style="font-weight:800">Total de óbitos maternos declarados</td><td style="font-weight:800">${fmt(c.total)}</td><td style="font-weight:800">100%</td></tr></tbody></table></div>`
}

/* ── render helpers ──────────────────────────────────────────────────────── */
const topbar = (d: { municipio: string; mesAno: string }, variant: 'pactos' | 'pi' = 'pactos') => `
  <div class="page-topbar">
    <span class="l">${variant === 'pi' ? `<img class="topbar-icon" src="/Logo%20Piau%C3%AD%20Primeira%20Inf%C3%A2ncia%202/PNG/PPI_Icone.png" alt="PPI"/>Piauí Primeira Infância` : 'Pacto pelas Crianças · Piauí Primeira Infância'}</span>
    <span class="r">${esc(d.municipio)} · ${esc(d.mesAno)}</span>
  </div>${variant === 'pi' ? '<div class="brand-strip"></div>' : ''}`

const pageFooter = (variant: 'pactos' | 'pi' = 'pactos') => variant === 'pi'
  ? `<div class="page-footer">
      <span class="wordmark">Piauí Primeira Infância</span>
      <span class="right"><span class="progress-row">${PAGINA_MARK}</span><span class="url">primeirainfancia.pi.gov.br · @piauiprimeirainfancia</span></span>
    </div><div class="brand-strip"></div>`
  : `<div class="page-footer">
      <span>Piauí Primeira Infância · SESAPI · SEDUC · SASC · Etipi</span>
      <span class="right">primeirainfancia.pi.gov.br</span>
    </div>`

/** Todo `sec` leva o ✦ fantasma no extremo direito; o CSS (reportThemePi.ts) só mostra no tema PI (capa clara), igual ao número fantasma. */
const sec = (num: string, accent: string, kicker: string, title: string, sub: string) => {
  // num '@grupo' = número SEQUENCIAL (ver numerarSecoes); literal ('1', '2'…) continua valendo nos relatórios focados
  const grupo = num.startsWith('@') ? num.slice(1) : null
  const ghostNum = grupo ? `⟦${grupo}|2⟧` : /^\d+$/.test(num) ? num.padStart(2, '0') : num
  return `
  <div class="sec" style="--ac:${accent}">
    <div class="sec-num">${grupo ? `⟦${grupo}⟧` : num}</div>
    <div class="isection-num">${esc(ghostNum)}</div>
    <div class="isection-star">✦</div>
    <div class="isection-pill"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><line x1="6" y1="20" x2="6" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="18" y1="20" x2="18" y2="14"/></svg></div>
    <div class="sec-tx"><span class="sec-kicker">${esc(kicker)}</span><h2>${esc(title)}</h2><p>${esc(sub)}</p></div>
  </div>`
}

/**
 * Capa única dos relatórios deste arquivo (geral, materna, infantil). Os três
 * usam a mesma estrutura — só muda o texto —, então ficam centralizados aqui
 * pra não divergirem: na variante 'pi' a capa é a clara v2 (marca d'água do
 * mapa em grafo, selo Nurturing Care, ícone-herói, faixa recuada dentro da
 * capa), espelhando docs/modelos/capa-clara-ppi-preview.html.
 */
const defsPi = (variant: 'pactos' | 'pi') =>
  variant === 'pi' ? `<svg width="0" height="0" style="position:absolute"><defs>${PPI_MAP_GRAPH_SYMBOL}</defs></svg>` : ''

function capaHtml(o: {
  variant: 'pactos' | 'pi'
  selo: string
  eyebrow: string
  pre: string
  nome: string
  lead: string
  meta: { label: string; valor: string }[]
  wordmark: string
  dataGeracao: string
  /** 'mensal' = acento verde + eyebrow em selo, pra não se confundir com a capa do relatório completo. */
  tom?: 'mensal'
}): string {
  const pi = o.variant === 'pi'
  const chip = pi
    ? `<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" width="13" height="13"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg><span class="label">Gerado em</span><span class="date">${esc(o.dataGeracao)}</span>`
    : `Gerado em ${esc(o.dataGeracao)}`
  return `<div class="page"><div class="capa${o.tom === 'mensal' ? ' capa-mensal' : ''}">
  <div class="capa-grain"></div><div class="capa-rings"></div><div class="capa-grid"></div>
  ${pi ? `<div class="capa-watermark-map"><svg viewBox="0 0 660 800" xmlns="http://www.w3.org/2000/svg"><use href="#ppi-map-graph"></use></svg></div>` : ''}
  <header class="capa-top">
    <div class="capa-id">${pi ? CAPA_ICON_SVG_COLOR : CAPA_ICON_SVG}<div class="div"></div>
      <div><strong>PIAUÍ PRIMEIRA INFÂNCIA</strong><span>${pi ? 'Governo do Estado do Piauí' : 'Pacto pelas Crianças · Governo do Estado'}</span></div>
    </div>
    <div class="capa-seal"><b>Governo do Estado do Piauí</b><span>${esc(o.selo)}</span></div>
  </header>
  <div class="capa-mid">
    <div class="capa-mid-row">
      <div class="capa-mid-text">
        <div class="capa-eyebrow"><span class="ln"></span><span>${esc(o.eyebrow)}</span></div>
        <h1><span class="pre">${esc(o.pre)}</span><span class="name">${esc(o.nome)}</span></h1>
        <p class="capa-lead">${esc(o.lead)}</p>
      </div>
      ${pi ? `<div class="capa-icon-hero"><img src="/Logo%20Piau%C3%AD%20Primeira%20Inf%C3%A2ncia%202/PNG/PPI_Icone.png" alt="PPI"/></div>` : ''}
    </div>
    <div class="capa-meta">
      ${o.meta.map(m => `<div class="capa-meta-item"><label>${esc(m.label)}</label><span>${esc(m.valor)}</span></div>`).join('')}
    </div>
  </div>
  <footer class="capa-bottom">
    <div class="capa-wordmark">${esc(o.wordmark)}</div>
    <div class="r"><span class="capa-chip">${chip}</span><span class="capa-url">primeirainfancia.pi.gov.br · @piauiprimeirainfancia</span></div>
  </footer>
  ${pi ? '<div class="brand-strip"></div>' : ''}
</div>${pi ? '' : '<div class="brand-strip"></div>'}</div>`
}

const C = { green: '#10956d', purple: '#9d4cb3', yellow: '#f0a92e', orange: '#e8650a', teal: '#0F766E', gold: '#caa24a', pink: '#ed4da3', navy: '#18406e', red: '#DC2626' }

const iaNote = (texto?: string) => texto
  ? `<div class="ia-note"><p><b>Apontamento:</b> <span data-editable>${esc(texto)}</span></p></div>`
  : ''

/* ── build ───────────────────────────────────────────────────────────────── */
/**
 * Troca os marcadores ⟦grupo⟧ / ⟦grupo|2⟧ (ver sec()) pelo número SEQUENCIAL da seção, na ordem em que aparece no documento
 * final — depois de filtrarTopicos, então escolher só algumas seções não deixa buracos. Páginas da mesma seção repartem o número.
 */
function numerarSecoes(html: string): string {
  const ordem = new Map<string, number>()
  return html.replace(/⟦([a-z0-9-]+)(\|2)?⟧/g, (_, g: string, pad?: string) => {
    if (!ordem.has(g)) ordem.set(g, ordem.size + 1)
    const v = String(ordem.get(g))
    return pad ? v.padStart(2, '0') : v
  })
}

/** Remove as páginas cujo tópico não foi escolhido (marcadores `<!--T:id-->` no template; id vazio = página fixa). */
function filtrarTopicos(html: string, topicos?: string[]): string {
  if (!topicos?.length) return html
  const [head, ...segs] = html.split('<!--T:')
  return head + segs.filter(seg => { const id = seg.slice(0, seg.indexOf('-->')); return !id || topicos.includes(id) }).map(seg => '<!--T:' + seg).join('')
}

export function buildReportHtml(d: ReportData, n: ReportNarrative, variant: 'pactos' | 'pi' = 'pactos', topicos?: string[]): string {
  const capaWordmark = variant === 'pi' ? 'Piauí Primeira Infância' : 'Pacto pelas Crianças'
  const isEst = d.escopo === 'estadual'
  const nomeLocal = isEst ? 'Piauí' : d.municipio
  const localComparativo = isEst ? 'Piauí' : 'Município'

  const fixCorLabel = (label: string) => {
    const clean = label.normalize('NFC').replace(/[�¿?]/g, '').trim().toLowerCase()
    const map: Record<string, string> = {
      'parda': 'Parda', 'branca': 'Branca', 'preta': 'Preta',
      'amarela': 'Amarela', 'indgena': 'Indígena', 'indigena': 'Indígena',
      'sem informao': 'Sem informação', 'sem informacao': 'Sem informação',
    }
    const key = clean.replace(/[^a-zíç ]/g, '')
    return map[key] || map[clean] || label
  }
  const corBars = d.cor.map(c =>
    `${barRowFx({label: fixCorLabel(c.label), pct: c.pct, value: c.total, width: w(c.pct), cls: c.cls})}`
  ).join('')

  const mesesRows = d.mesesParto.length
    ? d.mesesParto.map(m => `<tr><td>${esc(m.mes)}</td><td class="num">${fmt(m.n)}</td><td>${pct(m.pct)}</td><td><span class="badge badge-${m.badge}">${esc(m.relevancia)}</span></td></tr>`).join('')
    : `<tr><td colspan="4" style="text-align:center;color:var(--muted)">Sem dados de data provável de parto</td></tr>`

  const infRows = d.infTable.length
    ? d.infTable.map(r => `<tr><td>${esc(r.grupo)}</td><td class="num">${fmt(r.obitos)}</td><td class="num">${fmt(r.evitaveis)}</td><td>${pct(r.pctEvit)}</td></tr>`).join('')
    : `<tr><td colspan="4" style="text-align:center;color:var(--muted)">Sem óbitos registrados no período</td></tr>`

  const pesoRows = d.pesoDist.map(r => {
    const semDados = r.label.toLowerCase().includes('sem dados')
    return `<tr><td><span class="badge ${r.badge}">${esc(r.label)}</span></td><td class="num">${fmt(r.n)}</td><td>${pct(r.pct)}</td><td class="num">${semDados ? '—' : fmt(r.n12m)}</td><td class="num">${semDados ? '—' : fmt(r.nMais12m)}</td></tr>`
  }).join('')

  const badgeNut = (label: string) => {
    const l = label.toLowerCase()
    if (l === 'sem dados') return 'badge-gray'
    if (/muito baixo|muito baixa|magreza acentuada|microcefalia|perímetro baixo/i.test(label)) return 'badge-red'
    if (/baixo|baixa|magreza/i.test(label)) return 'badge-yellow'
    if (/normal/i.test(label)) return 'badge-green'
    return 'badge-yellow'
  }

  const estaturaRows = d.estaturaDist.map(r => {
    const semDados = r.label.toLowerCase().includes('sem dados')
    return `<tr><td><span class="badge ${badgeNut(r.label)}">${esc(r.label)}</span></td><td class="num">${fmt(r.n)}</td><td>${pct(r.pct)}</td><td class="num">${semDados ? '—' : fmt(r.n12m)}</td><td class="num">${semDados ? '—' : fmt(r.nMais12m)}</td></tr>`
  }).join('')
  const distRows12m = (rows: { label: string; n: number; pct: number; n12m: number; nMais12m: number }[]) =>
    rows.map(r => {
      const semDados = r.label.toLowerCase().includes('sem dados')
      return `<tr><td><span class="badge ${badgeNut(r.label)}">${esc(r.label)}</span></td><td class="num">${fmt(r.n)}</td><td>${pct(r.pct)}</td><td class="num">${semDados ? '—' : fmt(r.n12m)}</td><td class="num">${semDados ? '—' : fmt(r.nMais12m)}</td></tr>`
    }).join('')
  const cefalicoRows = distRows12m(d.cefalicoDist)
  const braquialRows = distRows12m(d.braquialDist)

  const bnccBlock = d.bncc
    ? `<div class="table-wrap"><table>
        <thead><tr><th>Alunos avaliados (BNCC, até o 2º ano EF)</th><th>Encam. Saúde</th><th>% Saúde</th><th>Encam. Assist. Social</th><th>% Assist. Social</th></tr></thead>
        <tbody><tr>
          <td class="num">${fmt(d.bncc.avaliadas)}</td>
          <td class="num">${fmt(d.bncc.encamSaude)}</td>
          <td>${pct(d.bncc.pctSaude)}</td>
          <td class="num">${fmt(d.bncc.encamAssist)}</td>
          <td>${pct(d.bncc.pctAssist)}</td>
        </tr></tbody>
      </table></div>`
    : `<div class="note">Sem avaliações BNCC registradas.</div>`

  const vacGrupos = d.vacinaGrupos.map(g => {
    const cards = g.items.map(v => {
      const cls = (v.pct ?? 0) >= 80 ? 'verde' : 'laranja'
      const wPct = Math.min(100, Math.max(0, v.pct ?? 0))
      return `<div class="vacina-card ${cls}">
        <label>${esc(v.label)}</label>
        <div class="vacina-progress"><div class="fill" style="width:${wPct}%"></div></div>
        <div class="vacina-pct">${v.pct === null ? '—' : pct(v.pct)}<small>/${esc(String(d.vacAno))}</small></div>
      </div>`
    }).join('')
    return `<div class="vacina-grupo"><div class="vacina-grupo-titulo">${esc(g.titulo)}</div><div class="vacina-grid">${cards}</div></div>`
  }).join('')

  const rendaBars = d.renda.map(r =>
    `${barRowFx({label: r.label, pct: r.pct, value: r.n, width: w(r.pct), cls: r.cls})}`
  ).join('')

  const benefBars = d.beneficios.map(b =>
    `${barRowFx({label: b.label, pct: b.pct, value: b.n, width: w(b.pct), cls: "c-yellow"})}`
  ).join('')

  const acessoBars = d.acessoServicos.map(a =>
    `${barRowFx({label: a.label, pct: a.pct, value: a.n, width: w(a.pct), cls: a.cls})}`
  ).join('')

  const insegBlock = d.insegQuestoes.map(q => `
    <div style="margin-bottom:16px">
      <p style="font-size:12.5px;color:var(--ink);font-weight:600;margin-bottom:8px;line-height:1.4">${esc(q.pergunta)}</p>
      <div style="display:flex;height:34px;border-radius:9px;overflow:hidden;box-shadow:inset 0 -2px 0 rgba(0,0,0,.08)">
        <div style="width:${w(q.pctNao)}%;min-width:64px;background:#f0a92e;display:flex;align-items:center;justify-content:center;color:#fff;font-size:11.5px;font-weight:700">Não · ${fmt(q.nao)} (${pct(q.pctNao)})</div>
        <div style="width:${w(q.pctSim)}%;min-width:64px;background:var(--navy);display:flex;align-items:center;justify-content:center;color:#fff;font-size:11.5px;font-weight:700">Sim · ${fmt(q.sim)} (${pct(q.pctSim)})</div>
      </div>
    </div>`).join('')
  const isq = d.insegQuestoes
  const insegLegend = `<div style="display:flex;justify-content:center;gap:18px;margin-bottom:16px">
    <span style="display:flex;align-items:center;gap:7px;font-size:11.5px;color:var(--muted);font-weight:600"><span style="width:11px;height:11px;border-radius:50%;background:#f0a92e"></span>Não</span>
    <span style="display:flex;align-items:center;gap:7px;font-size:11.5px;color:var(--muted);font-weight:600"><span style="width:11px;height:11px;border-radius:50%;background:var(--navy)"></span>Sim (insegurança)</span>
  </div>`

  const comp = (br: number | null, pi: number | null, mun: number | null, unidade: string) => `
    <div class="comparativo${isEst ? ' comparativo-2' : ''}">
      <div class="comp-card brasil"><div class="local">${iic('globe', 13)}Brasil (2025)</div><div class="taxa">${dec(br)}</div><div class="unidade">${unidade}</div></div>
      <div class="comp-card piaui"><div class="local">${iic('map-pin', 13)}Piauí (2025)</div><div class="taxa">${dec(pi)}</div><div class="unidade">${unidade}</div></div>
      ${isEst ? '' : `<div class="comp-card mun"><div class="local">${iic('building', 13)}${esc(nomeLocal)} (2025)</div><div class="taxa">${dec(mun)}</div><div class="unidade">${unidade}</div></div>`}
    </div>`

  const insightCards = n.insights.slice(0, 3).map((ins, i) =>
    `<div class="insight-card"><div class="insight-num">${i + 1}</div><div><h4 data-editable>${esc(ins.titulo)}</h4><p data-editable>${esc(ins.texto)}</p></div></div>`
  ).join('')

  const cartaLis = [
    `<li data-editable>As informações coletadas subsidiam o monitoramento das condições de vida das famílias e a tomada de decisões estratégicas, orientando intervenções intersetoriais em Assistência Social, Saúde, Educação e Proteção Social para o fortalecimento das políticas de Primeira Infância.</li>`,
    `<li data-editable>Incentivamos o preenchimento regular e correto do PPI por todas as equipes de saúde, educação e assistência social, reforçando o compromisso com a qualidade dos dados que fundamentam as decisões.</li>`,
    `<li data-editable>O Estado do Piauí reafirma seu apoio ${isEst ? 'aos municípios' : 'ao município'} por meio do ${variant === 'pi' ? 'Piauí Primeira Infância' : 'Pacto pelas Crianças'} e convida gestores a participarem dos próximos eventos de capacitação e alinhamento estratégico.</li>`,
  ].join('')

  const resumo = n.resumoExecutivo
    ? esc(n.resumoExecutivo)
    : `Este relatório consolida os indicadores da primeira infância de ${esc(d.municipio)}, integrando os cadastros da plataforma PPI, a mortalidade materna e infantil (SIM/DATASUS) e a cobertura vacinal, orientando a priorização de ações intersetoriais.`

  return numerarPaginas(numerarSecoes(filtrarTopicos(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Relatório — ${esc(d.municipio)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,500;12..96,600;12..96,700;12..96,800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;1,9..144,400;1,9..144,500&display=swap" rel="stylesheet">
<style>${STYLE}</style></head><body class="${variant === 'pi' ? 'theme-pi ' : ''}m22">

${defsPi(variant)}

<!-- CAPA -->
${capaHtml({
  variant,
  selo: `Primeira Infância · ${isEst ? 'Estadual' : 'Municipal'}`,
  eyebrow: `Relatório ${isEst ? 'Estadual' : 'Municipal'}`,
  pre: isEst ? 'Relatório Integrado do' : 'Município de',
  nome: isEst ? 'Estado do Piauí' : d.municipio,
  lead: 'Análise integrada de indicadores da primeira infância — saúde, educação e assistência social, sob o padrão Nurturing Care.',
  meta: [
    { label: 'Retrato acumulado até', valor: d.dataGeracao },
    { label: isEst ? 'Abrangência' : 'Território', valor: d.mesorregiao },
    { label: 'Coordenação', valor: variant === 'pi' ? 'PPI' : 'Isabel Fonteles' },
  ],
  wordmark: capaWordmark,
  dataGeracao: d.dataGeracao,
})}

<!-- PANORAMA GERAL -->
<!--T:--><div class="page">${topbar(d, variant)}
  ${sec('@panorama', C.gold, 'Síntese', 'Panorama Geral', 'Leitura integrada dos indicadores e principais pontos de atenção')}
  <div class="section-body">
    <p class="lead" data-editable>${resumo}</p>
    <div class="destaque-grid">
      <div class="destaque" style="--ac:${C.green}"><div class="k">Crianças de 0 a 6 anos</div><div class="v">${fmt(d.criancasTotal)}</div><div class="c">cadastradas no PPI</div></div>
      <div class="destaque" style="--ac:${C.purple}"><div class="k">Gestantes ativas</div><div class="v">${fmt(d.gestTotal)}</div><div class="c">${fmt(d.gestAltoRisco)} em alto risco</div></div>
      <div class="destaque" style="--ac:${C.yellow}"><div class="k">Mortalidade materna</div><div class="v">${dec(d.matMun)}</div><div class="c">óbitos / 100 mil NV${d.matAnoRecente ? ` · ${d.matAnoRecente}` : ''}</div></div>
      <div class="destaque" style="--ac:${C.orange}"><div class="k">Mortalidade infantil</div><div class="v">${dec(d.infMun)}</div><div class="c">óbitos / 1.000 NV${d.infAnoRecente ? ` · ${d.infAnoRecente}` : ''}</div></div>
    </div>
    <p style="text-align:right;font-size:11px;color:var(--muted);font-weight:600;margin-top:8px">Dados referentes a 2025</p>
    <div class="fontes-box"><h4>De onde vêm estes indicadores</h4><ul>
      <li><strong>Crianças de 0 a 6 anos e Gestantes ativas</strong> Cadastros da plataforma PPI — Piauí Primeira Infância, preenchidos pelas equipes municipais de saúde, educação e assistência social.</li>
      <li><strong>Mortalidade materna e infantil${d.matAnoRecente || d.infAnoRecente ? ` (ano de referência: ${[d.matAnoRecente, d.infAnoRecente].filter(Boolean).join(' / ')})` : ''}</strong> Sistema de Informação sobre Mortalidade — SIM (DATASUS / Ministério da Saúde), com taxas calculadas sobre os nascidos vivos do período.</li>
    </ul></div>
    <div class="note">Síntese gerada por inteligência artificial a partir dos dados consolidados. Os números são extraídos diretamente das bases oficiais; a análise textual destaca prioridades.</div>
  </div>
  ${pageFooter(variant)}
</div>

<!-- CRIANÇAS + GESTANTES -->
<!--T:demografia--><div class="page">${topbar(d, variant)}
  ${sec('@criancas', C.green, 'Cadastros', 'Crianças Cadastradas no PPI', 'Por faixa etária, zona de residência e cor/raça')}
  <div class="section-body">
    <div class="stat-grid cols-4">
      <div class="stat-card"><label>Total cadastrado</label><div class="value">${fmt(d.criancasTotal)}</div><div class="sub">crianças de 0 a 6 anos</div></div>
      <div class="stat-card c-navy"><label>0 a 3 anos</label><div class="value">${fmt(d.faixa.f03)}</div><div class="sub">${pct(d.criancasTotal ? d.faixa.f03 / d.criancasTotal * 100 : 0)} do total</div></div>
      <div class="stat-card c-yellow"><label>4 a 5 anos</label><div class="value">${fmt(d.faixa.f45)}</div><div class="sub">${pct(d.criancasTotal ? d.faixa.f45 / d.criancasTotal * 100 : 0)} do total</div></div>
      <div class="stat-card c-purple"><label>6 anos</label><div class="value">${fmt(d.faixa.f6)}</div><div class="sub">${pct(d.criancasTotal ? d.faixa.f6 / d.criancasTotal * 100 : 0)} do total</div></div>
    </div>
    <p class="subsection-title">Por zona de residência</p>
    <div class="bar-chart">
      ${barRowFx({label: "Zona Urbana", pct: d.zona.pctUrbana, value: d.zona.urbana, width: w(d.zona.pctUrbana)})}
      ${barRowFx({label: "Zona Rural", pct: d.zona.pctRural, value: d.zona.rural, width: w(d.zona.pctRural), cls: "c-navy"})}
    </div>
    <p class="subsection-title">Por cor/raça</p>
    <div class="bar-chart">${corBars}</div>
    <div class="fontes-box"><h4>Fonte dos dados</h4><ul><li><strong>Crianças cadastradas</strong> Dados coletados diretamente da plataforma PPI — Piauí Primeira Infância, a partir dos cadastros realizados pelas equipes municipais de saúde, educação e assistência social.</li></ul></div>
    ${iaNote(n.notas?.criancas)}
  </div>
  ${pageFooter(variant)}
</div>

<!--T:demografia--><div class="page">${topbar(d, variant)}
  ${sec('@gestantes', C.purple, 'Pré-natal', 'Gestantes Cadastradas na Plataforma', 'Dados gerais, adolescentes, estratificação de risco e meses prováveis de parto')}
  <div class="section-body">
    <div class="stat-grid cols-3">
      <div class="stat-card"><label>Total de gestantes</label><div class="value">${fmt(d.gestTotal)}</div></div>
      <div class="stat-card c-pink"><label>Gestantes adolescentes</label><div class="value">${fmt(d.gestAdolescentes)}</div><div class="sub">${pct(d.gestPctAdolescentes)} do total · até 19 anos</div></div>
      <div class="stat-card c-yellow"><label>Alto risco identificado</label><div class="value">${fmt(d.gestAltoRisco)}</div><div class="sub">Estratificação exclusiva do PPI</div></div>
    </div>
    <div class="alerta amarelo"><div class="alerta-icon">${icon('triangle-alert')}</div><div><h4>Estratificação de risco — funcionalidade exclusiva do PPI</h4><p>A estratificação de risco gestacional é uma funcionalidade nova e exclusiva da plataforma PPI, não disponível no sistema PEC. Permite ao município identificar proativamente gestantes que necessitam de atenção reforçada, antecipando complicações e garantindo um pré-natal mais seguro.</p></div></div>
    <div class="alerta verde"><div class="alerta-icon">${icon('stethoscope')}</div><div><h4>Gestantes de alto risco — Acompanhamento com Piauí Saúde Digital</h4><p>As gestantes classificadas como alto risco devem realizar <strong>acompanhamento conjunto com o Piauí Saúde Digital</strong>, programa do Governo do Estado que oferece telemedicina para todos os hospitais estaduais do Piauí. Condutas especializadas — incluindo obstetrícia de alto risco  — podem ser solicitadas diretamente pela plataforma, garantindo acesso sem deslocamento. Certifique-se de que todas essas gestantes estão <strong>cadastradas e atualizadas no PPI</strong> para melhor rastreabilidade e gestão dos dados.</p></div></div>
    <p class="subsection-title">Meses prováveis de parto</p>
    ${d.mesesParto.length
      ? lineChartLabels(d.mesesParto.map(m => ({ label: m.mes, value: m.n })), '#9d4cb3', 'Nº de gestantes com parto previsto por mês')
      : '<div class="note">Sem dados de data provável de parto registrados.</div>'}
    ${d.mesesParto.length ? `<div class="table-wrap"><table><thead><tr><th>Mês</th><th>Nº de gestantes</th><th>% do total</th><th>Relevância</th></tr></thead><tbody>${mesesRows}</tbody></table></div>` : ''}
    <div class="fontes-box"><h4>Fonte dos dados</h4><ul><li><strong>Gestantes cadastradas</strong> Dados coletados diretamente da plataforma PPI — Piauí Primeira Infância, incluindo a estratificação de risco gestacional, funcionalidade exclusiva do PPI.</li></ul></div>
    ${iaNote(n.notas?.gestantes)}
  </div>
  ${pageFooter(variant)}
</div>

<!-- MORTALIDADE MATERNA · PÁGINA 1 (PANORAMA + EVOLUÇÃO) -->
<!--T:mortalidade-materna--><div class="page">${topbar(d, variant)}
  ${sec('@materna', C.yellow, 'Vigilância', 'Mortalidade Materna', `Comparativo Brasil × Piauí${isEst ? '' : ` × ${localComparativo}`} · taxa por 100 mil NV`)}
  <div class="section-body">
    ${d.matAnoRecente ? `<div class="note" style="margin-bottom:14px">${iic('calendar')}Dados referentes ao ano de <strong>${d.matAnoRecente}</strong> · Fonte: SIM/DATASUS (Ministério da Saúde).</div>` : ''}
    ${comp(d.matBrasil, d.matPiaui, d.matMun, 'óbitos / 100 mil NV')}
    <div class="stat-grid cols-2">
      <div class="stat-card c-orange"><label>Óbitos maternos totais (2025)</label><div class="value">${fmt(d.matObitos)}</div><div class="sub">No período de referência</div></div>
      <div class="stat-card"><label>Variação</label><div class="value" style="color:${d.matTendencia === 'down' ? 'var(--green2)' : d.matTendencia === 'up' ? '#c12d2d' : 'var(--yellow)'}">${icon(d.matTendencia === 'up' ? 'trending-up' : d.matTendencia === 'down' ? 'trending-down' : 'move-right', 30, 2.4)}</div><span class="trend ${d.matTendencia === 'down' ? 'up' : d.matTendencia === 'up' ? 'down' : 'neutral'}">${esc(d.matTendLabel)}</span></div>
    </div>
    ${d.matPorAno.length ? `<p class="subsection-title">Evolução histórica da taxa de mortalidade materna</p>${lineChart(d.matPorAno, '#DC4850', 'Taxa por 100 mil nascidos vivos · Fonte: SIM/DATASUS')}` : ''}
  </div>
  ${pageFooter(variant)}
</div>

<!-- MORTALIDADE MATERNA · PÁGINA 2 (CAUSAS OBSTÉTRICAS + DIRETAS x INDIRETAS) -->
<!--T:mortalidade-materna--><div class="page">${topbar(d, variant)}
  ${sec('@materna', C.yellow, 'Vigilância', 'Mortalidade Materna', 'Detalhamento por causa obstétrica e evolução diretas × indiretas')}
  <div class="section-body">
    ${matCausaTable(d.matPorCausa, d.matAnoRecente)}
    ${d.matPorCausaPorAno.length ? `<p class="subsection-title">Evolução — Causas Diretas vs Indiretas</p>${lineChartCausas(d.matPorCausaPorAno)}` : ''}
    <div class="fontes-box"><h4>Fonte dos dados</h4><ul><li><strong>Mortalidade materna</strong> Sistema de Informação sobre Mortalidade — SIM (DATASUS / Ministério da Saúde)</li></ul></div>
    ${iaNote(n.notas?.mortMaterna)}
  </div>
  ${pageFooter(variant)}
</div>

<!--T:mortalidade-infantil--><div class="page">${topbar(d, variant)}
  ${sec('@infantil', C.yellow, 'Vigilância', 'Mortalidade Infantil', `Comparativo Brasil × Piauí${isEst ? '' : ` × ${localComparativo}`} · óbitos por grupo etário e causas evitáveis`)}
  <div class="section-body">
    ${d.infAnoRecente ? `<div class="note" style="margin-bottom:14px">${iic('calendar')}Dados referentes ao ano de <strong>${d.infAnoRecente}</strong> · Fonte: SIM/DATASUS (Ministério da Saúde).</div>` : ''}
    ${comp(d.infBrasil, d.infPiaui, d.infMun, 'óbitos / 1.000 NV')}
    ${d.infPorAno.length ? `<p class="subsection-title">Evolução histórica da taxa de mortalidade infantil</p>${lineChart(d.infPorAno, '#EA5F28', 'Taxa por 1.000 nascidos vivos · Fonte: SIM/DATASUS')}` : ''}
    <p class="subsection-title">Óbitos por grupo etário e causas evitáveis</p>
    <div class="table-wrap"><table><thead><tr><th>Grupo etário</th><th>Óbitos totais</th><th>Causas evitáveis</th><th>% evitáveis</th></tr></thead><tbody>${infRows}</tbody></table></div>
    <div class="fontes-box"><h4>Fonte dos dados</h4><ul><li><strong>Mortalidade infantil</strong> Sistema de Informação sobre Mortalidade — SIM (DATASUS / Ministério da Saúde)</li></ul></div>
    ${iaNote(n.notas?.mortInfantil)}
  </div>
  ${pageFooter(variant)}
</div>

<!-- NUTRIÇÃO · PESO E ESTATURA -->
<!--T:nutricao--><div class="page">${topbar(d, variant)}
  ${sec('@nutricao', C.purple, 'Nutrição', 'Estado Nutricional das Crianças', 'Peso e Estatura · valores absolutos e percentuais')}
  <div class="section-body">
    <p class="subsection-title">Peso (valores absolutos e %)</p>
    <div class="table-wrap"><table><thead><tr><th>Classificação</th><th>Nº de crianças</th><th>Percentual</th><th>Menos de 6 meses da última medida</th><th>Mais de 6 meses da última medida</th></tr></thead><tbody>${pesoRows}</tbody></table></div>
    <div class="note">${iic('info')}Crianças classificadas como "Sem dados" estão cadastradas no PPI, mas ainda não possuem nenhuma medida de peso registrada.</div>
    ${d.estaturaDist.length ? `<p class="subsection-title" style="margin-top:20px">Estatura (valores absolutos e %)</p>
    <div class="table-wrap"><table><thead><tr><th>Classificação</th><th>Nº de crianças</th><th>Percentual</th><th>Menos de 6 meses da última medida</th><th>Mais de 6 meses da última medida</th></tr></thead><tbody>${estaturaRows}</tbody></table></div>` : ''}
    ${iaNote(n.notas?.nutricao)}
  </div>
  ${pageFooter(variant)}
</div>

<!-- NUTRIÇÃO · PERÍMETROS -->
<!--T:nutricao--><div class="page">${topbar(d, variant)}
  ${sec('@nutricao', C.purple, 'Nutrição', 'Estado Nutricional das Crianças', 'Perímetro Cefálico e Perímetro Braquial · valores absolutos e percentuais')}
  <div class="section-body">
    ${d.cefalicoDist.length ? `<p class="subsection-title">Perímetro Cefálico (valores absolutos e %)</p>
    <div class="table-wrap"><table><thead><tr><th>Classificação</th><th>Nº de crianças</th><th>Percentual</th><th>Menos de 6 meses da última medida</th><th>Mais de 6 meses da última medida</th></tr></thead><tbody>${cefalicoRows}</tbody></table></div>` : ''}
    ${d.braquialDist.length ? `<p class="subsection-title">Perímetro Braquial (valores absolutos e %)</p>
    <div class="table-wrap"><table><thead><tr><th>Classificação</th><th>Nº de crianças</th><th>Percentual</th><th>Menos de 6 meses da última medida</th><th>Mais de 6 meses da última medida</th></tr></thead><tbody>${braquialRows}</tbody></table></div>` : ''}
    <div class="note">${iic('bar-chart')}O <strong>Perímetro Braquial</strong> é exclusivo do PPI — o PEC não possui este campo. Dado essencial para identificação precoce de desnutrição aguda.</div>
    <div class="fontes-box"><h4>Fonte dos dados</h4><ul><li><strong>Perímetro Cefálico e Braquial</strong> Dados coletados diretamente da plataforma PPI — Piauí Primeira Infância, registrados pelas equipes de saúde durante o acompanhamento nutricional.</li></ul></div>
    ${iaNote(n.notas?.nutricao)}
  </div>
  ${pageFooter(variant)}
</div>

<!-- EDUCAÇÃO + VACINAÇÃO -->
<!--T:educacao--><div class="page">${topbar(d, variant)}
  ${sec('@educacao', C.green, 'Educação', 'Educação e Matrícula Escolar', 'Crianças de 0 a 6 anos · rede pública apenas')}
  <div class="section-body">
    <div class="alerta amarelo"><div class="alerta-icon">${icon('graduation-cap')}</div><div><h4>Atenção: dados de matrícula ainda em consolidação</h4><p>Os números de matrícula registrados no PPI são <strong>válidos e refletem o trabalho já realizado pelas equipes</strong>. Como ainda existem <strong>matrículas não lançadas na plataforma</strong>, recomenda-se <strong>fortalecer o cadastro</strong> de todas as crianças no PPI e <strong>identificar, junto às secretarias de educação do município</strong>, as crianças que já estão matriculadas mas ainda não constam aqui — incluindo a rede privada. Assim os dados do PPI passam a representar fielmente a realidade local.</p></div></div>
    <div class="stat-grid cols-2" style="margin-top:14px">
      <div class="stat-card"><label>Com matrícula registrada (rede pública)</label><div class="value">${fmt(d.matriculados)}</div><div class="sub">${pct(d.pctMatriculados)} do total de crianças cadastradas · Urbana: ${fmt(d.matUrbana)} · Rural: ${fmt(d.matRural)}</div><span class="trend up">${icon('check', 12)} Cobertura pública</span></div>
      <div class="stat-card c-orange"><label>Sem informação de matrícula no PPI</label><div class="value">${fmt(d.naoMatriculados)}</div><div class="sub">${pct(d.pctNaoMatriculados)} do total de crianças cadastradas · Urbana: ${fmt(d.naoUrbana)} · Rural: ${fmt(d.naoRural)}</div><span class="trend neutral">${icon('triangle-alert', 12)} Observação</span></div>
    </div>
    <div class="alerta azul" style="margin-top:14px"><div class="alerta-icon">${icon('file-text')}</div><div><h4>Observação</h4><p>As <strong>${fmt(d.naoMatriculados)}</strong> crianças sem informação de matrícula na Plataforma Piauí Primeira Infância (PPI) podem incluir crianças matriculadas na <strong>rede privada de ensino</strong> ou em <strong>sistemas próprios dos municípios</strong> que ainda não possuem integração com a plataforma.</p><p style="margin-top:8px">Para garantir maior precisão no acompanhamento dos indicadores educacionais da Primeira Infância, recomenda-se que:</p><ul style="margin:8px 0 0;padding-left:18px"><li>As crianças matriculadas na rede privada tenham suas informações devidamente registradas na Plataforma PPI;</li><li>Os municípios que utilizam sistemas próprios de gestão educacional entrem em contato com a equipe técnica do PPI para avaliação e implementação de integrações de dados.</li></ul><p style="margin-top:8px">A atualização e integração dessas informações são fundamentais para ampliar a qualidade das análises e fortalecer o acompanhamento da primeira infância no município.</p></div></div>
    <p class="subsection-title" style="margin-top:20px">Avaliações pela equipe de educação (BNCC)</p>
    ${bnccBlock}
    <div class="note">${iic('book-open')}<strong>Atenção à população:</strong> nesta tabela os dados são de <strong>alunos até o 2º ano do Ensino Fundamental</strong> (a avaliação BNCC vai até essa série), e não só de crianças de 0 a 6 anos como no restante da seção. As avaliações seguem os descritores da BNCC. <strong>Encam. Saúde</strong> = respostas do tipo "Avaliação com especialista". <strong>Encam. Assist. Social</strong> = respostas do tipo "Acompanhamento".</div>
    ${iaNote(n.notas?.educacao)}
  </div>
  ${pageFooter(variant)}
</div>
${d.encamEspecialidade.length ? `
<!-- TAXA DE RECOMENDAÇÃO POR ESPECIALIDADE -->
<!--T:educacao--><div class="page">${topbar(d, variant)}
  ${sec('@educacao', C.green, 'Educação', 'Taxa de Recomendação por Especialidade', 'Encaminhamentos das avaliações BNCC, por área especializada')}
  <div class="section-body">
    <div style="background:#fff;border-radius:13px;border:1px solid var(--line);padding:20px 24px;margin-bottom:16px;box-shadow:0 2px 10px rgba(20,35,60,.04)">
      <p style="font-family:'Bricolage Grotesque',sans-serif;font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:1.2px;color:var(--navy);text-align:center;margin-bottom:18px">Taxa de recomendação por especialidade</p>
      ${d.encamEspecialidade.map((e, i) => {
        const bg = i % 2 === 0 ? '#e8650a' : '#18406e'
        const barW = Math.min(100, Math.max(2, e.pct))
        return `<div style="margin-bottom:14px">
          <p style="font-size:12px;font-weight:600;color:var(--ink);margin-bottom:6px">${esc(e.label)}</p>
          <div style="background:#e8e3d8;border-radius:8px;overflow:hidden;height:36px;position:relative">
            <div style="width:${barW}%;background:${bg};height:100%;border-radius:8px;display:flex;align-items:center;padding-left:12px;min-width:90px">
              <span style="color:#fff;font-family:'Bricolage Grotesque',sans-serif;font-size:13px;font-weight:800;white-space:nowrap">${pct(e.pct)}&nbsp;&nbsp;${fmt(e.n)}</span>
            </div>
          </div>
        </div>`
      }).join('')}
    </div>
    <div class="note">${iic('bar-chart')}O percentual de cada especialidade é calculado sobre o total de alunos <strong>avaliados pela BNCC</strong> (${fmt(d.bncc?.avaliadas ?? 0)} alunos, <strong>até o 2º ano do Ensino Fundamental</strong> — população específica desta avaliação, diferente das crianças de 0 a 6 anos do restante desta seção). Uma mesma criança pode receber mais de uma recomendação.</div>
    <div class="fontes-box"><h4>Fonte dos dados</h4><ul><li><strong>Encaminhamentos por especialidade</strong> Dados das avaliações BNCC registradas na plataforma PPI — Piauí Primeira Infância pelas equipes de educação.</li></ul></div>
    ${iaNote(n.notas?.educacao)}
  </div>
  ${pageFooter(variant)}
</div>` : ''}

<!--T:cobertura-vacinal--><div class="page">${topbar(d, variant)}
  ${sec('@vacinal', C.teal, 'Imunização', 'Cobertura Vacinal', 'Crianças de 0 a 6 anos · calendário básico nacional')}
  <div class="section-body">
    <div class="vacina-legenda">
      <span><span class="dot" style="background:#10956d"></span>Meta atingida (≥ 80%)</span>
      <span><span class="dot" style="background:#e8650a"></span>Abaixo da meta (&lt; 80%)</span>
      <span style="margin-left:auto;font-style:italic">Ano de referência: ${esc(String(d.vacAno))}</span>
    </div>
    ${vacGrupos}
    <div class="note">${iic('bar-chart')}A cobertura vacinal é um índice — pode exceder 100% por captação de doses de não residentes. Meta mínima: 80%. Meta ideal: 95%.<br><strong>Fonte:</strong> Rede Nacional de Dados em Saúde — RNDS / SI-PNI</div>
    ${iaNote(n.notas?.vacinal)}
  </div>
  ${pageFooter(variant)}
</div>

<!-- SOCIOECONÔMICO · PÁGINA 1 (CONTEXTO + ACESSO + RENDA) -->
<!--T:assistencia--><div class="page">${topbar(d, variant)}
  ${sec('@assistencia', C.orange, 'Assistência Social', 'Dados Socioeconômicos das Famílias', 'Estrutura familiar, renda, benefícios sociais e vulnerabilidades')}
  <div class="section-body">
    <div class="context-card" style="margin-bottom:20px"><span class="ic">${icon('clipboard-list', 17)}</span><p>Os indicadores apresentados são construídos a partir das informações coletadas pelos Educadores Sociais do Primeira infancia no SUAS/Criança Feliz durante as visitas domiciliares realizadas junto às gestantes, crianças e famílias acompanhadas. Os dados são obtidos por meio de questionários estruturados e instrumentos de acompanhamento aplicados in loco, permitindo identificar características socioeconômicas, condições de saúde, desenvolvimento infantil, acesso a direitos, situações de vulnerabilidade social, segurança alimentar, inclusão social e fatores de risco que impactam a primeira infância.</p></div>
    <div class="stat-grid cols-2">
      <div class="stat-card c-navy"><label>Famílias avaliadas (Assist. Social)</label><div class="value">${fmt(d.assistTotal)}</div></div>
      <div class="stat-card"><label>Famílias com benefício social</label><div class="value">${fmt(d.bolsaFamilia)}</div></div>
    </div>
    ${d.acessoServicos.length ? `<p class="subsection-title">Acesso a serviços <span style="font-weight:400;color:var(--muted)">(% em relação às famílias avaliadas)</span></p><div class="bar-chart">${acessoBars}</div>` : ''}
    ${d.renda.length ? `<p class="subsection-title">Famílias por faixa de renda per capita <span style="font-weight:400;color:var(--muted)">(% em relação às famílias visitadas)</span></p><div class="bar-chart">${rendaBars}</div>` : ''}
  </div>
  ${pageFooter(variant)}
</div>

<!-- SOCIOECONÔMICO · PÁGINA 2 (BENEFÍCIOS + APONTAMENTOS) -->
<!--T:assistencia--><div class="page">${topbar(d, variant)}
  ${sec('@assistencia', C.orange, 'Assistência Social', 'Dados Socioeconômicos das Famílias', 'Benefícios sociais acessados e considerações finais')}
  <div class="section-body">
    ${d.beneficios.length ? `<p class="subsection-title">Principais benefícios sociais acessados <span style="font-weight:400;color:var(--muted)">(% em relação às famílias beneficiárias)</span></p><div class="bar-chart">${benefBars}</div><div class="warn-card"><span class="ic">${iic('triangle-alert', 15)}</span><p>A soma das porcentagens pode exceder 100%, pois uma mesma família pode acessar mais de um benefício social.</p></div>` : ''}
    ${iaNote(n.notas?.socioeconomico)}
    <div class="context-card" style="margin-top:20px"><span class="ic">${icon('target', 17)}</span><p>As informações coletadas subsidiam o monitoramento contínuo das condições de vida das famílias, a identificação de demandas prioritárias e a tomada de decisões estratégicas para o fortalecimento das políticas públicas voltadas à Primeira Infância. Os indicadores possibilitam ainda a análise territorial das vulnerabilidades, o acompanhamento da efetividade das ações desenvolvidas e o direcionamento de intervenções intersetoriais nas áreas de Assistência Social, Saúde, Educação e Proteção Social.</p></div>
  </div>
  ${pageFooter(variant)}
</div>

<!-- CARACTERIZAÇÃO DE CRIANÇAS -->
${d.criancaCaracterizacao ? `
<!--T:assistencia--><div class="page">${topbar(d, variant)}
  ${sec('@assistencia', C.purple, 'Assistência Social', 'Caracterização de Crianças', 'Perfil das crianças acompanhadas pelas visitas domiciliares')}
  <div class="section-body">
    <div style="font-size:11px;color:var(--muted);margin-bottom:18px">Fonte: Plataforma PPI (roteiros de visita domiciliar) · Dados coletados desde 2025</div>
    <div class="stat-grid cols-4">
      <div class="stat-card"><label>Total de crianças</label><div class="value">${fmt(d.criancaCaracterizacao.totalCriancas)}</div><div class="sub">acompanhadas nas visitas</div></div>
      <div class="stat-card c-navy"><label>Sem RCN</label><div class="value">${fmt(d.criancaCaracterizacao.totalCriancas - d.criancaCaracterizacao.rcn.sim)}</div><div class="sub">${pct(100 - d.criancaCaracterizacao.rcn.pctSim)} do total</div></div>
      <div class="stat-card c-yellow"><label>Sem nome do pai</label><div class="value">${fmt(d.criancaCaracterizacao.totalCriancas - d.criancaCaracterizacao.paisRcn.sim)}</div><div class="sub">${pct(100 - d.criancaCaracterizacao.paisRcn.pctSim)} do total</div></div>
      <div class="stat-card c-orange"><label>Possuem laudo médico</label><div class="value">${fmt(d.criancaCaracterizacao.laudo.sim)}</div><div class="sub">${pct(d.criancaCaracterizacao.laudo.pctSim)} do total</div></div>
    </div>
    <div class="stat-grid cols-3" style="margin-top:13px">
      <div class="stat-card c-pink"><label>Com problema de saúde</label><div class="value">${fmt(d.criancaCaracterizacao.problemaSaude.sim)}</div><div class="sub">${pct(d.criancaCaracterizacao.problemaSaude.pctSim)} do total</div></div>
      <div class="stat-card c-purple"><label>Sem acesso à creche</label><div class="value">${fmt(d.criancaCaracterizacao.semCreche.sim)}</div><div class="sub">${pct(d.criancaCaracterizacao.semCreche.pctSim)} do total</div></div>
      <div class="stat-card c-yellow"><label>Sem pré-escola</label><div class="value">${fmt(d.criancaCaracterizacao.semPreEscola.sim)}</div><div class="sub">${pct(d.criancaCaracterizacao.semPreEscola.pctSim)} do total</div></div>
    </div>
    <div class="alerta-critico" style="margin-top:13px">
      <div class="alerta-critico-header"><div class="icon">🚨</div><div><h3>ALERTA: Trabalho infantil identificado</h3><p class="sub">Situação de violação de direitos que requer atenção imediata</p></div></div>
      <div class="alerta-critico-grid" style="grid-template-columns:repeat(2,1fr)">
        <div class="alerta-num-box"><div class="big">${fmt(d.criancaCaracterizacao.trabalhoInfantil.sim)}</div><div class="lbl">Crianças em situação<br>de trabalho infantil</div></div>
        <div class="alerta-num-box"><div class="big">${pct(d.criancaCaracterizacao.trabalhoInfantil.pctSim)}</div><div class="lbl">Das crianças<br>acompanhadas</div></div>
      </div>
      <p style="color:rgba(255,255,255,.78);font-size:11px;margin-top:14px;line-height:1.5;position:relative;z-index:1">Encaminhamento ao <strong style="color:#fff">Conselho Tutelar</strong> e à rede de proteção.</p>
    </div>
    ${iaNote(n.notas?.criancas_carac)}
  </div>
  ${pageFooter(variant)}
</div>` : ''}

<!-- CARACTERIZAÇÃO DA GESTANTE -->
${d.gestanteCaracterizacao ? `
<!--T:assistencia--><div class="page">${topbar(d, variant)}
  ${sec('@assistencia', C.pink, 'Assistência Social', 'Caracterização da Gestante', 'Perfil das gestantes acompanhadas pelas visitas domiciliares')}
  <div class="section-body">
    <div style="font-size:11px;color:var(--muted);margin-bottom:18px">Fonte: Plataforma PPI (roteiros de visita domiciliar) · Dados coletados desde 2025</div>
    <div class="stat-grid cols-2">
      <div class="stat-card"><label>Total de gestantes</label><div class="value">${fmt(d.gestanteCaracterizacao.totalGestantes)}</div><div class="sub">acompanhadas nas visitas</div></div>
      <div class="stat-card c-navy"><label>Realizaram pré-natal</label><div class="value">${fmt(d.gestanteCaracterizacao.preNatal.sim)}</div><div class="sub">${pct(d.gestanteCaracterizacao.preNatal.pctSim)} do total</div></div>
    </div>
    <div class="alerta-critico" style="margin-top:13px">
      <div class="alerta-critico-header"><div class="icon">🚨</div><div><h3>ALERTA: Gestantes que relataram violência</h3><p class="sub">Indicador de altíssima prioridade para a rede de proteção</p></div></div>
      <div class="alerta-critico-grid stat-grid cols-2" style="grid-template-columns:repeat(2,1fr);justify-items:center;align-items:stretch">
        <div class="alerta-num-box"><div class="big">${fmt(d.gestanteCaracterizacao.violencia.sim)}</div><div class="lbl">Gestantes relataram<br>situação de violência</div></div>
        <div class="alerta-num-box"><div class="big">${pct(d.gestanteCaracterizacao.violencia.pctSim)}</div><div class="lbl">Do total de gestantes<br>acompanhadas</div></div>
      </div>
    </div>
    ${d.gestanteCaracterizacao.faixaEtaria.length ? `
    <p class="subsection-title" style="margin-top:20px">Faixa etária das gestantes</p>
    <div class="table-wrap"><table>
      <thead><tr><th>Faixa etária</th><th>Total</th><th>Percentual</th></tr></thead>
      <tbody>${d.gestanteCaracterizacao.faixaEtaria.map(f => `<tr><td>${esc(f.label)}</td><td class="num">${fmt(f.total)}</td><td>${pct(f.pct)}</td></tr>`).join('')}</tbody>
    </table></div>` : ''}
    ${iaNote(n.notas?.gestantes_carac)}
  </div>
  ${pageFooter(variant)}
</div>` : ''}

<!-- COMUNIDADES TRADICIONAIS / ETNIAS -->
${d.comunidades.length ? `
<!--T:assistencia--><div class="page">${topbar(d, variant)}
  ${sec('@assistencia', C.teal, 'Assistência Social', 'Comunidades Tradicionais e Etnias', 'Distribuição das famílias por tipo de comunidade')}
  <div class="section-body">
    <div style="font-size:11px;color:var(--muted);margin-bottom:18px">Fonte: Plataforma PPI (roteiros de visita domiciliar) · Dados coletados desde 2025</div>
    <p class="subsection-title">Distribuição por comunidade</p>
    <div class="bar-chart">${d.comunidades.map((r, i) => {
      const colors = ['','c-navy','c-yellow','c-purple','c-orange','c-pink','c-navy','c-yellow']
      return `${barRowFx({label: fmtLabel(r.comunidade), pct: r.pct, value: r.total, width: w(r.pct), cls: colors[i % colors.length]})}`
    }).join('')}</div>
    ${iaNote(n.notas?.comunidades)}
  </div>
  ${pageFooter(variant)}
</div>` : ''}

<!-- ABASTECIMENTO DE ÁGUA -->
${d.abastecimentoAgua.length ? `
<!--T:assistencia--><div class="page">${topbar(d, variant)}
  ${sec('@assistencia', C.teal, 'Assistência Social', 'Abastecimento de Água', 'Formas de abastecimento e acesso a saneamento básico')}
  <div class="section-body">
    <div style="font-size:11px;color:var(--muted);margin-bottom:18px">Fonte: Plataforma PPI (roteiros de visita domiciliar) · Dados coletados desde 2025</div>
    ${(() => {
      const total = d.abastecimentoAgua.reduce((s, a) => s + a.familias, 0) || 1
      const max = Math.max(...d.abastecimentoAgua.map(a => a.familias)) || 1
      const cls = ['', 'c-navy', 'c-yellow', 'c-purple', 'c-orange', 'c-pink']
      return `<div class="bar-chart">${d.abastecimentoAgua.map((a, i) => `${barRowFx({label: a.opcao, pct: a.familias / total * 100, value: a.familias, width: w(a.familias / max * 100), cls: cls[i % cls.length]})}`).join('')}</div>`
    })()}
    ${d.pctSemSaneamento != null ? `
    <div class="alerta-critico" style="margin-top:18px">
      <div class="alerta-critico-header"><div class="icon">🚱</div><div><h3>ALERTA: Famílias sem saneamento básico</h3><p class="sub">Indicador de vulnerabilidade estrutural</p></div></div>
      <div class="alerta-critico-grid" style="grid-template-columns:repeat(2,1fr)">
        <div class="alerta-num-box"><div class="big">${pct(d.pctSemSaneamento)}</div><div class="lbl">Das famílias sem<br>acesso a saneamento</div></div>
        <div class="alerta-num-box"><div class="big">${fmt(d.familiasSemSaneamento)}</div><div class="lbl">Famílias em situação<br>de vulnerabilidade</div></div>
      </div>
    </div>` : ''}
    ${iaNote(n.notas?.saneamento)}
  </div>
  ${pageFooter(variant)}
</div>` : ''}

<!-- INDICADORES DE VULNERABILIDADE -->
${d.indicadores.length ? `
<!--T:assistencia--><div class="page">${topbar(d, variant)}
  ${sec('@assistencia', C.orange, 'Assistência Social', 'Indicadores de Vulnerabilidade', 'Indicadores sintéticos de vulnerabilidade das famílias')}
  <div class="section-body">
    <div style="font-size:11px;color:var(--muted);margin-bottom:18px">Fonte: Plataforma PPI (roteiros de visita domiciliar) · Dados coletados desde 2025</div>
    <div style="display:flex;flex-direction:column;gap:10px">
      ${d.indicadores.map(ind => {
        const dotColor = ind.pctVuln >= 50 ? '#d04141' : ind.pctVuln >= 25 ? '#f0a92e' : '#10956d'
        return `<div style="display:flex;align-items:center;gap:12px;background:#fff;border:1px solid var(--line);border-radius:10px;padding:14px 18px;box-shadow:0 2px 8px rgba(20,35,60,.03)">
          <span style="width:12px;height:12px;border-radius:50%;background:${dotColor};flex-shrink:0"></span>
          <div style="flex:1">
            <div style="font-size:12.5px;font-weight:600;color:var(--ink);margin-bottom:3px">${esc(ind.label)}</div>
            <div style="font-size:11px;color:var(--muted)">${fmt(ind.n)} de ${fmt(ind.total)} famílias · ${pct(ind.pctVuln)} em vulnerabilidade</div>
          </div>
          <div style="font-family:'Bricolage Grotesque',sans-serif;font-size:20px;font-weight:800;color:${dotColor};flex-shrink:0">${pct(ind.pctVuln)}</div>
        </div>`
      }).join('')}
    </div>
    ${iaNote(n.notas?.indicadores)}
  </div>
  ${pageFooter(variant)}
</div>` : ''}

<!-- ESCOLARIDADE DOS RESPONSÁVEIS -->
${d.escolaridadeResponsaveis.length ? `
<!--T:assistencia--><div class="page">${topbar(d, variant)}
  ${sec('@assistencia', C.green, 'Assistência Social', 'Escolaridade dos Responsáveis', 'Nível de escolaridade dos responsáveis familiares')}
  <div class="section-body">
    <div style="font-size:11px;color:var(--muted);margin-bottom:18px">Fonte: Plataforma PPI (roteiros de visita domiciliar) · Dados coletados desde 2025</div>
    <p class="subsection-title">Distribuição por nível de escolaridade</p>
    <div class="bar-chart">${d.escolaridadeResponsaveis.map((r, i) => {
      const colors = ['','c-navy','c-yellow','c-purple','c-orange','c-pink','c-navy','c-yellow']
      return `${barRowFx({label: fmtEsc(r.nivel), pct: r.pct, value: r.total, width: w(r.pct), cls: colors[i % colors.length]})}`
    }).join('')}</div>
    ${iaNote(n.notas?.escolaridadeResponsaveis)}
  </div>
  ${pageFooter(variant)}
</div>` : ''}

<!-- ENCAMINHAMENTOS RECOMENDADOS -->
<!--T:assistencia--><div class="page">${topbar(d, variant)}
  ${sec('@assistencia', C.orange, 'Assistência Social', 'Encaminhamentos Recomendados', 'Ações sugeridas com base no perfil socioeconômico das famílias')}
  <div class="section-body">
    <div class="alerta verde"><div class="alerta-icon">${icon('handshake')}</div><div><h4>Encaminhamentos recomendados — Assistência Social</h4><p>Com base no perfil socioeconômico identificado, recomenda-se fortalecer as seguintes ações de encaminhamento:</p><ul style="margin-top:8px;padding-left:18px;font-size:11.5px;color:var(--muted);line-height:1.8">
      <li><strong>Bolsa Família e programas sociais:</strong> identificar famílias com renda abaixo do corte elegível que ainda não recebem o benefício e encaminhá-las ao CRAS para inclusão ou atualização cadastral no CadÚnico.</li>
      <li><strong>Fortalecimento junto à Assistência Social:</strong> articular com o CRAS/CREAS o acompanhamento sistemático das famílias em vulnerabilidade extrema, priorizando aquelas com insegurança alimentar e crianças na primeira infância.</li>
      <li><strong>Outros programas sociais:</strong> verificar elegibilidade para BPC/LOAS, Tarifa Social de Energia Elétrica e demais programas estaduais e federais disponíveis.</li>
      <li><strong>Cadastro e atualização no PPI:</strong> manter os dados socioeconômicos atualizados na plataforma PPI para que as famílias em situação de vulnerabilidade sejam corretamente identificadas e priorizadas.</li>
    </ul></div></div>
    <div class="fontes-box"><h4>Fonte dos dados</h4><ul><li><strong>Encaminhamentos recomendados</strong> Orientações baseadas nos indicadores socioeconômicos coletados pelas equipes de Assistência Social via plataforma PPI — Piauí Primeira Infância.</li></ul></div>
    ${iaNote(n.notas?.socioeconomico)}
  </div>
  ${pageFooter(variant)}
</div>

<!-- SEGURANÇA ALIMENTAR  -->
<!--T:assistencia--><div class="page">${topbar(d, variant)}
  ${sec('@assistencia', C.orange, 'Assistência Social', 'Segurança Alimentar ', ' insegurança alimentar das famílias')}
  <div class="section-body">
    ${insegLegend}
    ${insegBlock || '<div class="note">Sem respostas registradas para as perguntas de segurança alimentar.</div>'}
    <div class="note" style="margin-top:14px">${iic('clipboard-list')}<strong>Fonte:</strong> dados coletados e registrados diretamente na <strong>plataforma PPI</strong>.</div>
    <div class="alerta-critico" style="margin-top:8px">
      <div class="alerta-critico-header"><div class="icon">🚨</div><div><h3>ALERTA: Insegurança Alimentar</h3><p class="sub">Indicador de altíssima prioridade para política pública</p></div></div>
      <div class="alerta-critico-grid">
        <div class="alerta-num-box"><div class="big">${fmt(isq[0]?.sim)}</div><div class="lbl">Famílias ficaram sem<br>dinheiro para comida</div></div>
        <div class="alerta-num-box"><div class="big">${fmt(isq[1]?.sim)}</div><div class="lbl">Reduziram a variedade<br>de alimentos</div></div>
        <div class="alerta-num-box"><div class="big">${pct(isq[0]?.pctSim)}</div><div class="lbl">Das famílias relatam<br>insegurança alimentar</div></div>
      </div>
    </div>
    ${iaNote(n.notas?.insegurancaAlimentar)}
  </div>
  ${pageFooter(variant)}
</div>

<!-- CARRETINHA DE SAÚDE -->
<!--T:carretinha-->${d.carretinha ? `<div class="page">${topbar(d, variant)}
  ${sec('@carretinha', C.teal, 'Saúde Móvel', 'Carretinha de Saúde', 'Atendimentos por unidade móvel · especialidade · perfil dos pacientes')}
  <div class="section-body">
    <div class="stat-grid cols-4">
      <div class="stat-card"><label>Total de atendimentos</label><div class="value">${fmt(d.carretinha.total)}</div><div class="sub">todos os atendimentos</div></div>
      <div class="stat-card c-navy"><label>Unidades (carretinhas)</label><div class="value">${d.carretinha.porCarretinha.length}</div><div class="sub">carretinhas ativas</div></div>
      <div class="stat-card c-yellow"><label>Prescrição de óculos</label><div class="value">${fmt(d.carretinha.comOculos)}</div><div class="sub">${pct(d.carretinha.pctOculos)} dos atend. em oftalmologia (${fmt(d.carretinha.totalOftalmologia)})</div></div>
      <div class="stat-card c-purple"><label>Municípios atendidos</label><div class="value">${fmt(d.carretinha.totalMunicipios)}</div><div class="sub">municípios com atendimento</div></div>
    </div>

    <p class="subsection-title">Atendimentos por carretinha</p>
    <div class="bar-chart">${d.carretinha.porCarretinha.map(r =>
      `${barRowFx({label: r.label, pct: r.pct, value: r.total, width: w(r.pct)})}`
    ).join('')}</div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:4px">
      <div>
        <p class="subsection-title">Por especialidade</p>
        <div class="bar-chart">${d.carretinha.porEspecialidade.map((r, i) => {
          const colors = ['','c-navy','c-yellow','c-purple','c-orange','c-pink','c-navy','c-yellow']
          return `${barRowFx({label: fixCorLabel(r.label), pct: r.pct, value: r.total, width: w(r.pct), cls: colors[i % colors.length]})}`
        }).join('')}</div>
      </div>
      <div>
        <p class="subsection-title">Por faixa etária</p>
        <div class="bar-chart">${d.carretinha.porIdade.map((r, i) => {
          const colors = ['','c-navy','c-yellow','c-purple','c-orange','c-pink']
          return `${barRowFx({label: fixCorLabel(r.label), pct: r.pct, value: r.total, width: w(r.pct), cls: colors[i % colors.length]})}`
        }).join('')}</div>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:8px">
      <div>
        <p class="subsection-title">Por zona de moradia</p>
        <div class="bar-chart">${d.carretinha.porZona.map((r, i) =>
          `${barRowFx({label: r.label, pct: r.pct, value: r.total, width: w(r.pct), cls: i === 0 ? '' : 'c-navy'})}`
        ).join('')}</div>
      </div>
      <div>
        <p class="subsection-title">Por cor/raça</p>
        <div class="bar-chart">${d.carretinha.porCor.map((r, i) => {
          const colors = ['','c-yellow','c-purple','c-orange','c-pink']
          return `${barRowFx({label: fixCorLabel(r.label), pct: r.pct, value: r.total, width: w(r.pct), cls: colors[i % colors.length]})}`
        }).join('')}</div>
      </div>
    </div>
    <div class="fontes-box"><h4>Fonte dos dados</h4><ul><li><strong>Carretinha de Saúde</strong> Dados dos atendimentos realizados pelas unidades móveis de saúde — Programa Carretinha de Saúde, registrados na plataforma PPI.</li></ul></div>
    ${iaNote(n.notas?.carretinha)}
  </div>
  ${pageFooter(variant)}
</div>` : ''}

<!-- IMPLANTAÇÃO DA PLATAFORMA · PÁGINA 1 (PROFISSIONAIS + UNIDADES POR ÁREA) -->
<!--T:implantacao-->${d.implantacao ? `<div class="page">${topbar(d, variant)}
  ${sec('@implantacao', C.gold, 'Implantação', 'Implantação da Plataforma', 'Profissionais e unidades cadastradas, por área de atuação')}
  <div class="section-body">

    <!-- 1. PROFISSIONAIS CADASTRADOS (POR ÁREA) -->
    <p class="subsection-title">Profissionais cadastrados por área de atuação</p>
    <div class="total-wrap">
      <div class="stat-card c-navy top-accent"><label>Total de profissionais</label><div class="value">${fmt(d.implantacao.profissionais.porArea.total)}</div><div class="sub">todas as áreas</div></div>
    </div>
    <div class="bar-chart">${(() => {
      const pa = d.implantacao!.profissionais.porArea
      const t = pa.total || 1
      const areas: [string, number, string][] = [['Saúde', pa.saude, ''], ['Educação', pa.educacao, 'c-yellow'], ['Assistência Social', pa.assistencia, 'c-purple']]
      return areas.map(([label, nn, cls]) => `${barRowFx({label: label, pct: nn / t * 100, value: nn, width: w(nn / t * 100), cls: cls})}`).join('')
    })()}</div>

    <!-- 2. UNIDADES CADASTRADAS (POR ÁREA) -->
    <p class="subsection-title" style="margin-top:20px">Unidades cadastradas por área de atuação</p>
    <div class="total-wrap">
      <div class="stat-card c-navy top-accent"><label>Total de unidades</label><div class="value">${fmt(d.implantacao.unidades.total)}</div><div class="sub">todas as áreas</div></div>
    </div>
    <div class="bar-chart">${(() => {
      const ua = d.implantacao!.unidades
      const t = ua.total || 1
      const areas: [string, number, string][] = [['Saúde', ua.porArea.saude, ''], ['Educação', ua.porArea.educacao, 'c-yellow'], ['Assistência Social', ua.porArea.assistencia, 'c-purple']]
      return areas.map(([label, nn, cls]) => `${barRowFx({label: label, pct: nn / t * 100, value: nn, width: w(nn / t * 100), cls: cls})}`).join('')
    })()}</div>

    <div class="fontes-box"><h4>Fonte dos dados</h4><ul><li><strong>Implantação da Plataforma</strong> Cadastros de profissionais e unidades registrados diretamente na plataforma PPI — Piauí Primeira Infância, pelas equipes de saúde, educação e assistência social.</li></ul></div>
    ${iaNote(n.notas?.implantacao)}
  </div>
  ${pageFooter(variant)}
</div>

<!-- IMPLANTAÇÃO DA PLATAFORMA · PÁGINA 2 (SOLICITAÇÕES DE CADASTRO) -->
<!--T:implantacao--><div class="page">${topbar(d, variant)}
  ${sec('@implantacao', C.gold, 'Implantação', 'Solicitações de Cadastro', `Solicitações recebidas · por área de atuação${isEst ? ' e por território' : ''}`)}
  <div class="section-body">

    <!-- 3. SOLICITAÇÕES DE CADASTRO -->
    <div class="total-wrap">
      <div class="stat-card c-orange top-accent"><label>Total de solicitações</label><div class="value">${fmt(d.implantacao.solicitacoes.total)}</div><div class="sub">solicitações de cadastro recebidas</div></div>
    </div>

    <p class="subsection-title">Solicitações por área de atuação</p>
    ${d.implantacao.solicitacoes.porArea.length
      ? `<div class="bar-chart">${(() => {
          const rows = d.implantacao!.solicitacoes.porArea
          const max = Math.max(...rows.map(r => r.total), 1)
          const total = rows.reduce((s, r) => s + r.total, 0) || 1
          const cls = ['', 'c-navy', 'c-yellow', 'c-purple', 'c-orange', 'c-pink']
          return rows.map((r, i) => `${barRowFx({label: fmtLabel(r.area), pct: r.total / total * 100, value: r.total, width: w(r.total / max * 100), cls: cls[i % cls.length]})}`).join('')
        })()}</div>`
      : '<div class="note">Sem solicitações de cadastro registradas no período.</div>'}

    ${isEst && d.implantacao.solicitacoes.porTerritorio.length ? `
    <p class="subsection-title" style="margin-top:20px">Solicitações por território</p>
    <div class="bar-chart">${(() => {
      const rows = d.implantacao!.solicitacoes.porTerritorio
      const max = Math.max(...rows.map(r => r.total), 1)
      const total = rows.reduce((s, r) => s + r.total, 0) || 1
      const cls = ['', 'c-navy', 'c-yellow', 'c-purple', 'c-orange', 'c-pink']
      return rows.map((r, i) => `${barRowFx({label: fmtLabel(r.territorio), pct: r.total / total * 100, value: r.total, width: w(r.total / max * 100), cls: cls[i % cls.length]})}`).join('')
    })()}</div>` : ''}

    <div class="fontes-box"><h4>Fonte dos dados</h4><ul><li><strong>Solicitações de cadastro</strong> Solicitações registradas diretamente na plataforma PPI — Piauí Primeira Infância, pelas equipes de saúde, educação e assistência social.</li></ul></div>
    ${iaNote(n.notas?.implantacao)}
  </div>
  ${pageFooter(variant)}
</div>` : ''}

<!-- INSIGHTS + CARTA -->
<!--T:--><div class="page">${topbar(d, variant)}
  ${sec('@insights', C.gold, 'Inteligência', variant === 'pi' ? 'Orientações e Insights' : 'Orientações e Insights (Pacto pelas crianças)', `Recomendações estratégicas com base nos dados ${isEst ? 'do estado' : 'do município'}`)}
  <div class="section-body">
    ${insightCards}
    <div class="alerta verde" style="margin-top:6px"><div class="alerta-icon">${icon('laptop')}</div><div><h4>Piauí Saúde Digital — Telemedicina para condutas especializadas</h4><p>Para todos os casos que demandem conduta especializada — incluindo gestantes de alto risco, crianças com alterações nutricionais graves, suspeita de microcefalia ou macrocefalia, e situações de saúde mental —, recomenda-se acionar o <strong>Piauí Saúde Digital</strong>, programa do Governo do Estado que conecta todos os hospitais estaduais à telemedicina. O acesso facilita segunda opinião especializada, teleconsulta e telediagnóstico sem necessidade de deslocamento da família. Manter o cadastro atualizado no <strong>PPI</strong> garante que essas crianças e gestantes sejam corretamente identificadas e acompanhadas pela rede.</p></div></div>
  </div>
  ${pageFooter(variant)}
</div>

<!--T:--><div class="page">${topbar(d, variant)}
  ${sec('@carta', C.green, 'Compromisso', variant === 'pi' ? `Carta ${isEst ? 'ao Estado' : 'ao Município'}` : `Carta do Pacto ${isEst ? 'ao Estado' : 'ao Município'}`, 'Reconhecimento e recomendações para gestores locais')}
  <div class="section-body">
    <div class="carta"><div class="carta-accent"></div>
      <h3>Carta de Recomendações — ${esc(isEst ? 'Estado do Piauí' : 'Município de ' + d.municipio)}</h3>
      <p class="sub-carta">${variant === 'pi' ? 'Piauí Primeira Infância · Governo do Estado do Piauí' : 'Do Pacto pelas Crianças · Governo do Estado do Piauí'}</p>
      <ul class="carta-lista">${cartaLis}</ul>
      <div class="carta-assinatura">${variant === 'pi'
        ? '<div class="avatar">PI</div><div><strong>Piauí Primeira Infância</strong><span>Coordenação de Primeira Infância · Governo do Estado do Piauí</span></div>'
        : '<div class="avatar">IF</div><div><strong>Isabel Fonteles</strong><span>Primeira-Dama do Estado do Piauí · Coordenadora do Pacto pelas Crianças</span></div>'}</div>
    </div>
    <div class="fontes-box"><h4>Fontes Consolidadas do Relatório</h4><ul>
      <li><strong>Cadastros de crianças e gestantes</strong> Plataforma PPI — Piauí Primeira Infância</li>
      <li><strong>Mortalidade materna e infantil</strong> Sistema de Informação sobre Mortalidade — SIM (DATASUS / MS)</li>
      <li><strong>Cobertura vacinal</strong> Rede Nacional de Dados em Saúde — RNDS / SI-PNI</li>
      <li><strong>Matrícula escolar (rede pública)</strong> Plataforma PPI / SEDUC</li>
      <li><strong>Dados socioeconômicos e insegurança alimentar</strong>  / Coletada pelas equipes de Assistência Social via Plataforma PPI</li>
    </ul></div>
  </div>
  <div class="brand-strip" style="margin-top:auto"></div>
  ${pageFooter(variant)}
</div>

<!--T:--><script>
(function () {
  // Edição inline dos apontamentos: o modal envia { type:'ppi-edit', on:bool }
  window.addEventListener('message', function (ev) {
    if (!ev.data || ev.data.type !== 'ppi-edit') return;
    document.body.classList.toggle('ppi-editing', !!ev.data.on);
    document.querySelectorAll('[data-editable]').forEach(function (el) {
      el.contentEditable = ev.data.on ? 'true' : 'false';
      if (ev.data.on) el.spellcheck = false;
    });
    if (ev.data.on) {
      var first = document.querySelector('[data-editable]');
      if (first) { first.focus(); }
    }
  });
})();
</script>
<script>${PAGINAR_JS}</script>
</body></html>`, topicos)))
}

/* ═══════════════════════════════════════════════════════════════════════════
   RELATÓRIO FOCADO — MORTALIDADE MATERNA
   Mesmo design do relatório completo, mas apenas com o bloco de mortalidade
   materna (equivalente aos slides de Mortalidade Materna da apresentação):
   comparativo, evolução, causas, "Principais Causas Identificadas" e a
   Estratégia PPI (com Linha de Emergência Obstétrica e Piauí Saúde Digital).
   ═══════════════════════════════════════════════════════════════════════════ */
export interface MatReportInput {
  municipio: string
  escopo: 'municipal' | 'estadual'
  mesAno: string
  dataGeracao: string
  mesorregiao: string
  matBrasil: number | null
  matPiaui: number | null
  matMun: number | null
  matObitos: number
  matTendencia: 'up' | 'down' | 'neutral'
  matTendLabel: string
  matPorAno: ReportMatPorAno[]
  matAnoRecente: number | null
  matPorCausa: ReportMatPorCausa | null
  matPorCausaPorAno: ReportMatPorCausaPorAno[]
  nota?: string
}

export function buildMortalidadeMaternaReportHtml(d: MatReportInput, variant: 'pactos' | 'pi' = 'pactos'): string {
  const isEst = d.escopo === 'estadual'
  const nomeLocal = isEst ? 'Piauí' : d.municipio
  const anoRef = d.matAnoRecente

  const comp = (br: number | null, pi: number | null, mun: number | null, unidade: string) => `
    <div class="comparativo${isEst ? ' comparativo-2' : ''}">
      <div class="comp-card brasil"><div class="local">${iic('globe', 13)}Brasil (2025)</div><div class="taxa">${dec(br)}</div><div class="unidade">${unidade}</div></div>
      <div class="comp-card piaui"><div class="local">${iic('map-pin', 13)}Piauí (2025)</div><div class="taxa">${dec(pi)}</div><div class="unidade">${unidade}</div></div>
      ${isEst ? '' : `<div class="comp-card mun"><div class="local">${iic('building', 13)}${esc(nomeLocal)} (2025)</div><div class="taxa">${dec(mun)}</div><div class="unidade">${unidade}</div></div>`}
    </div>`

  /* ── "Principais Causas Identificadas" — três cards (espelha a apresentação) ── */
  const cats: { color: string; bg: string; icon: string; title: string; sub: string; items: string[] }[] = [
    { color: '#E11D2A', bg: '#FCE9EA', icon: 'heart-pulse', title: 'Hipertensão', sub: 'Síndromes hipertensivas da gestação e puerpério', items: ['Eclâmpsia no puerpério', 'Pré-eclâmpsia não especificada'] },
    { color: '#E8650A', bg: '#FDEEE0', icon: 'droplet', title: 'Hemorragia', sub: 'Hemorragias obstétricas', items: ['Hemorragia pós-parto imediato', 'Inércia uterina'] },
    { color: '#0E9DB8', bg: '#E3F4F7', icon: 'biohazard', title: 'Infecção', sub: 'Infecções da gestação e do puerpério', items: ['Infecção puerperal', 'Infecção do trato urinário na gravidez'] },
  ]
  const causaCards = cats.map(c => `
    <div style="flex:1;min-width:0;border:1.5px solid ${c.color};border-radius:14px;overflow:hidden;background:#fff;box-shadow:0 6px 16px ${c.color}22">
      <div style="background:${c.color};padding:12px 10px 26px;text-align:center;color:#fff;font-weight:800;font-size:15px;letter-spacing:.01em">${esc(c.title)}</div>
      <div style="display:flex;justify-content:center;margin-top:-22px"><div style="width:44px;height:44px;border-radius:50%;background:${c.bg};border:1.5px solid ${c.color};display:flex;align-items:center;justify-content:center;color:${c.color}">${icon(c.icon, 22, 2.1)}</div></div>
      <div style="padding:8px 14px 14px;text-align:center">
        <p style="font-size:11px;color:var(--muted);margin:6px 0 10px;line-height:1.35">${esc(c.sub)}</p>
        ${c.items.map(it => `<div style="display:flex;align-items:flex-start;gap:8px;text-align:left;margin:7px 0"><span style="width:9px;height:9px;border-radius:3px;background:${c.color};flex-shrink:0;margin-top:4px"></span><span style="font-size:11.5px;color:var(--ink)">${esc(it)}</span></div>`).join('')}
      </div>
    </div>`).join('')

  const chips: { txt: string; c: string }[] = [
    { txt: 'Doenças do aparelho circulatório', c: '#9333EA' },
    { txt: 'Doenças respiratórias na gravidez', c: '#0EA5B7' },
    { txt: 'Diabetes mellitus tipo 1', c: '#E11D2A' },
    { txt: 'Gravidez ectópica', c: '#E8650A' },
    { txt: 'Causa obstétrica não especificada', c: '#2563C9' },
  ]
  const chipsHtml = chips.map(ch => `<span style="display:inline-flex;align-items:center;gap:7px;border:1px solid ${ch.c};background:${ch.c}14;color:${ch.c};font-size:11px;font-weight:700;padding:6px 12px;border-radius:999px"><span style="width:8px;height:8px;border-radius:50%;background:${ch.c}"></span>${esc(ch.txt)}</span>`).join('')

  /* ── Estratégia PPI — 7 ações (espelha a apresentação) ── */
  const estrategias: { color: string; icon: string; title: string; desc: string }[] = [
    { color: C.green,  icon: 'clipboard-list', title: 'Estratificação precoce do risco gestacional', desc: 'Identificação oportuna de gestantes de risco ainda no pré-natal da Atenção Primária, com a classificação de risco registrada e atualizada no PPI.' },
    { color: C.teal,   icon: 'stethoscope',    title: 'Acompanhamento das gestantes de alto risco', desc: 'Monitoramento contínuo e referenciado para serviços especializados, com condutas de obstetrícia de alto risco apoiadas pelo Piauí Saúde Digital.' },
    { color: '#E11D2A', icon: 'siren',         title: 'Linha de Emergência Obstétrica', desc: 'Acionamento imediato diante de sinais de gravidade — hemorragia, hipertensão grave e infecção/sepse —, com regulação ágil de leito e transporte para a maternidade de referência.' },
    { color: C.purple, icon: 'laptop',         title: 'Piauí Saúde Digital · Telemedicina', desc: 'Telemedicina conectada a todos os hospitais estaduais: teleconsulta, telediagnóstico e segunda opinião especializada para condutas obstétricas sem deslocamento da família.' },
    { color: C.yellow, icon: 'calendar',       title: 'Vigilância ativa do puerpério', desc: 'Acompanhamento sistemático no pós-parto — principal janela dos óbitos maternos tardios — para identificação precoce de complicações.' },
    { color: C.orange, icon: 'activity',       title: 'Monitoramento em tempo real', desc: 'Casos acompanhados pela Plataforma Piauí Primeira Infância, com dados atualizados e rastreabilidade individual de cada gestante.' },
    { color: C.navy,   icon: 'handshake',      title: 'Integração entre serviços', desc: 'Conexão entre Atenção Primária, maternidades e serviços especializados para intervenções oportunas em toda a rede de cuidado.' },
  ]
  const estrategiaCards = estrategias.map((e, i) => `
    <div style="display:flex;align-items:stretch;gap:14px;border:1px solid var(--line);border-left:5px solid ${e.color};border-radius:10px;background:#fff;padding:12px 16px;margin-bottom:10px">
      <div style="flex-shrink:0;width:40px;height:40px;border-radius:11px;background:${e.color};color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:17px;align-self:center">${i + 1}</div>
      <div style="flex-shrink:0;display:flex;align-items:center;color:${e.color}">${icon(e.icon, 20, 2)}</div>
      <div style="min-width:0">
        <h4 style="margin:0 0 3px;font-size:13.5px;font-weight:800;color:var(--ink)">${esc(e.title)}</h4>
        <p style="margin:0;font-size:11.5px;color:var(--muted);line-height:1.4">${esc(e.desc)}</p>
      </div>
    </div>`).join('')

  const resumo = `Este relatório apresenta o panorama da mortalidade materna ${isEst ? 'do estado do Piauí' : `do município de ${esc(d.municipio)}`}, com base no Sistema de Informação sobre Mortalidade (SIM/DATASUS): comparativo com Brasil e Piauí, evolução histórica, detalhamento por causa obstétrica e a estratégia do Piauí Primeira Infância para redução dos óbitos evitáveis.`

  return numerarPaginas(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Mortalidade Materna — ${esc(nomeLocal)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,500;12..96,600;12..96,700;12..96,800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;1,9..144,400;1,9..144,500&display=swap" rel="stylesheet">
<style>${STYLE}</style></head><body class="${variant === 'pi' ? 'theme-pi ' : ''}m22">

${defsPi(variant)}

<!-- CAPA -->
${capaHtml({
  variant,
  selo: `Vigilância · ${isEst ? 'Estadual' : 'Municipal'}`,
  eyebrow: 'Relatório de Vigilância',
  pre: 'Mortalidade Materna',
  nome: isEst ? 'Estado do Piauí' : d.municipio,
  lead: 'Panorama dos óbitos maternos declarados, causas obstétricas e estratégia de enfrentamento — Fonte: SIM/DATASUS.',
  meta: [
    { label: 'Período de Referência', valor: d.mesAno },
    { label: isEst ? 'Abrangência' : 'Território', valor: d.mesorregiao },
    { label: 'Ano dos dados', valor: String(anoRef ?? '—') },
  ],
  wordmark: variant === 'pi' ? 'Piauí Primeira Infância' : 'Pacto pelas Crianças',
  dataGeracao: d.dataGeracao,
})}

<!-- MORTALIDADE MATERNA -->
<div class="page">${topbar(d, variant)}
  ${sec('1', C.yellow, 'Vigilância', 'Mortalidade Materna', `Comparativo Brasil × Piauí${isEst ? '' : ` × ${esc(nomeLocal)}`} · taxa por 100 mil NV`)}
  <div class="section-body">
    <p class="lead">${resumo}</p>
    ${anoRef ? `<div class="note" style="margin-bottom:14px">${iic('calendar')}Dados referentes ao ano de <strong>${anoRef}</strong> · Fonte: SIM/DATASUS (Ministério da Saúde).</div>` : ''}
    ${comp(d.matBrasil, d.matPiaui, d.matMun, 'óbitos / 100 mil NV')}
    <div class="stat-grid cols-2">
      <div class="stat-card c-orange"><label>Óbitos maternos totais (${anoRef ?? '2025'})</label><div class="value">${fmt(d.matObitos)}</div><div class="sub">No período de referência</div></div>
      <div class="stat-card"><label>Variação</label><div class="value" style="color:${d.matTendencia === 'down' ? 'var(--green2)' : d.matTendencia === 'up' ? '#c12d2d' : 'var(--yellow)'}">${icon(d.matTendencia === 'up' ? 'trending-up' : d.matTendencia === 'down' ? 'trending-down' : 'move-right', 30, 2.4)}</div><span class="trend ${d.matTendencia === 'down' ? 'up' : d.matTendencia === 'up' ? 'down' : 'neutral'}">${esc(d.matTendLabel)}</span></div>
    </div>
    ${d.matPorAno.length ? `<p class="subsection-title">Evolução histórica da taxa de mortalidade materna</p>${lineChart(d.matPorAno, '#f0a92e', 'Taxa por 100 mil nascidos vivos · Fonte: SIM/DATASUS')}` : ''}
    ${d.matPorCausaPorAno.length ? `<p class="subsection-title">Evolução — Causas Diretas vs Indiretas</p>${lineChartCausas(d.matPorCausaPorAno)}` : ''}
    ${matCausaTable(d.matPorCausa, anoRef)}
    <div class="fontes-box"><h4>Fonte dos dados</h4><ul><li><strong>Mortalidade materna</strong> Sistema de Informação sobre Mortalidade — SIM (DATASUS / Ministério da Saúde)</li></ul></div>
    ${iaNote(d.nota)}
  </div>
  ${pageFooter(variant)}
</div>

<!-- PRINCIPAIS CAUSAS IDENTIFICADAS -->
<div class="page">${topbar(d, variant)}
  ${sec('2', C.yellow, 'Vigilância', 'Principais Causas Identificadas', 'Detalhamento dos óbitos maternos declarados por causa obstétrica')}
  <div class="section-body">
    <p class="lead">Predominância de causas obstétricas diretas nas declarações de óbito materno.</p>
    <div style="display:flex;gap:16px;align-items:stretch;margin:6px 0 18px">${causaCards}</div>
    <div class="alerta amarelo"><div class="alerta-icon">${icon('info')}</div><div><h4>Outras condições registradas</h4><p>Casos associados a outras complicações clínicas e obstétricas:</p><div style="display:flex;flex-wrap:wrap;gap:9px;margin-top:10px">${chipsHtml}</div></div></div>
  </div>
  ${pageFooter(variant)}
</div>

<!-- ESTRATÉGIA PPI -->
<div class="page">${topbar(d, variant)}
  ${sec('3', C.green, 'Estratégia', 'Estratégia PPI', 'Ações do Piauí Primeira Infância para redução da mortalidade materna')}
  <div class="section-body">
    ${estrategiaCards}
    <div class="alerta azul" style="margin-top:4px"><div class="alerta-icon">${icon('target')}</div><div><h4>Objetivo</h4><p>Reduzir a mortalidade materna por meio de intervenções oportunas e integração da rede de cuidado — da Atenção Primária às maternidades de referência.</p></div></div>
    <div class="fontes-box"><h4>Fonte dos dados</h4><ul><li><strong>Mortalidade materna</strong> Sistema de Informação sobre Mortalidade — SIM (DATASUS / Ministério da Saúde)</li></ul></div>
  </div>
  <div class="brand-strip" style="margin-top:auto"></div>
  ${pageFooter(variant)}
</div>

<script>
(function () {
  window.addEventListener('message', function (ev) {
    if (!ev.data || ev.data.type !== 'ppi-edit') return;
    document.body.classList.toggle('ppi-editing', !!ev.data.on);
    document.querySelectorAll('[data-editable]').forEach(function (el) {
      el.contentEditable = ev.data.on ? 'true' : 'false';
      if (ev.data.on) el.spellcheck = false;
    });
    if (ev.data.on) { var first = document.querySelector('[data-editable]'); if (first) first.focus(); }
  });
})();
</script>
<script>${PAGINAR_JS}</script>
</body></html>`)
}

export interface InfReportInput {
  municipio: string
  escopo: 'municipal' | 'estadual'
  mesAno: string
  dataGeracao: string
  mesorregiao: string
  infBrasil: number | null
  infPiaui: number | null
  infMun: number | null
  infTable: ReportInfRow[]
  infPorAno: ReportMatPorAno[]
  infAnoRecente: number | null
  nota?: string
}

/**
 * Relatório de Mortalidade Infantil — mesmo layout do de Mortalidade Materna
 * (buildMortalidadeMaternaReportHtml), só com dados reais (comparativo,
 * evolução, detalhamento por grupo etário). Sem seções de "causas
 * identificadas"/"estratégia": não temos conteúdo curado equivalente ao
 * "Alerta 2026" pra mortalidade infantil ainda.
 */
export function buildMortalidadeInfantilReportHtml(d: InfReportInput, variant: 'pactos' | 'pi' = 'pactos'): string {
  const isEst = d.escopo === 'estadual'
  const nomeLocal = isEst ? 'Piauí' : d.municipio
  const anoRef = d.infAnoRecente

  const comp = (br: number | null, pi: number | null, mun: number | null, unidade: string) => `
    <div class="comparativo${isEst ? ' comparativo-2' : ''}">
      <div class="comp-card brasil"><div class="local">${iic('globe', 13)}Brasil (2025)</div><div class="taxa">${dec(br)}</div><div class="unidade">${unidade}</div></div>
      <div class="comp-card piaui"><div class="local">${iic('map-pin', 13)}Piauí (2025)</div><div class="taxa">${dec(pi)}</div><div class="unidade">${unidade}</div></div>
      ${isEst ? '' : `<div class="comp-card mun"><div class="local">${iic('building', 13)}${esc(nomeLocal)} (2025)</div><div class="taxa">${dec(mun)}</div><div class="unidade">${unidade}</div></div>`}
    </div>`

  const infRows = d.infTable.length
    ? d.infTable.map(r => `<tr><td>${esc(r.grupo)}</td><td class="num">${fmt(r.obitos)}</td><td class="num">${fmt(r.evitaveis)}</td><td>${pct(r.pctEvit)}</td></tr>`).join('')
    : `<tr><td colspan="4" style="text-align:center;color:var(--muted)">Sem óbitos registrados no período</td></tr>`

  const resumo = `Este relatório apresenta o panorama da mortalidade infantil ${isEst ? 'do estado do Piauí' : `do município de ${esc(d.municipio)}`}, com base no Sistema de Informação sobre Mortalidade (SIM/DATASUS): comparativo com Brasil e Piauí, evolução histórica e detalhamento por grupo etário (neonatal, pós-neonatal e infantil).`

  return numerarPaginas(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Mortalidade Infantil — ${esc(nomeLocal)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,500;12..96,600;12..96,700;12..96,800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;1,9..144,400;1,9..144,500&display=swap" rel="stylesheet">
<style>${STYLE}</style></head><body class="${variant === 'pi' ? 'theme-pi ' : ''}m22">

${defsPi(variant)}

<!-- CAPA -->
${capaHtml({
  variant,
  selo: `Vigilância · ${isEst ? 'Estadual' : 'Municipal'}`,
  eyebrow: 'Relatório de Vigilância',
  pre: 'Mortalidade Infantil',
  nome: isEst ? 'Estado do Piauí' : d.municipio,
  lead: 'Panorama dos óbitos infantis declarados por grupo etário — Fonte: SIM/DATASUS.',
  meta: [
    { label: 'Período de Referência', valor: d.mesAno },
    { label: isEst ? 'Abrangência' : 'Território', valor: d.mesorregiao },
    { label: 'Ano dos dados', valor: String(anoRef ?? '—') },
  ],
  wordmark: variant === 'pi' ? 'Piauí Primeira Infância' : 'Pacto pelas Crianças',
  dataGeracao: d.dataGeracao,
})}

<!-- MORTALIDADE INFANTIL -->
<div class="page">${topbar(d, variant)}
  ${sec('1', C.orange, 'Vigilância', 'Mortalidade Infantil', `Comparativo Brasil × Piauí${isEst ? '' : ` × ${esc(nomeLocal)}`} · taxa por 1.000 NV`)}
  <div class="section-body">
    <p class="lead">${resumo}</p>
    ${anoRef ? `<div class="note" style="margin-bottom:14px">${iic('calendar')}Dados referentes ao ano de <strong>${anoRef}</strong> · Fonte: SIM/DATASUS (Ministério da Saúde).</div>` : ''}
    ${comp(d.infBrasil, d.infPiaui, d.infMun, 'óbitos / 1.000 NV')}
    ${d.infPorAno.length ? `<p class="subsection-title">Evolução histórica da taxa de mortalidade infantil</p>${lineChart(d.infPorAno, '#e8650a', 'Taxa por 1.000 nascidos vivos · Fonte: SIM/DATASUS')}` : ''}
    <p class="subsection-title">Óbitos por grupo etário e causas evitáveis${anoRef ? ` (${anoRef})` : ''}</p>
    <div class="table-wrap"><table><thead><tr><th>Grupo etário</th><th>Óbitos totais</th><th>Causas evitáveis</th><th>% evitáveis</th></tr></thead><tbody>${infRows}</tbody></table></div>
    <div class="fontes-box"><h4>Fonte dos dados</h4><ul><li><strong>Mortalidade infantil</strong> Sistema de Informação sobre Mortalidade — SIM (DATASUS / Ministério da Saúde)</li></ul></div>
    ${iaNote(d.nota)}
  </div>
  <div class="brand-strip" style="margin-top:auto"></div>
  ${pageFooter(variant)}
</div>

<script>
(function () {
  window.addEventListener('message', function (ev) {
    if (!ev.data || ev.data.type !== 'ppi-edit') return;
    document.body.classList.toggle('ppi-editing', !!ev.data.on);
    document.querySelectorAll('[data-editable]').forEach(function (el) {
      el.contentEditable = ev.data.on ? 'true' : 'false';
      if (ev.data.on) el.spellcheck = false;
    });
    if (ev.data.on) { var first = document.querySelector('[data-editable]'); if (first) first.focus(); }
  });
})();
</script>
<script>${PAGINAR_JS}</script>
</body></html>`)
}

/* ═══════════════════════════════════════════════════════════════════════════
   REVISTA — MORTALIDADE MATERNA (versão técnico-editorial)
   Recria a revista "Mortalidade Materna no Piauí · Alerta 2026" com o design
   do nosso relatório (capa navy, sec(), cards .destaque/.alerta, fontes-box).
   Conteúdo editorial curado (dados parciais 2026); constantes no topo do build.
   ═══════════════════════════════════════════════════════════════════════════ */

/* gráfico de linha da revista: domínio fixo, linha de referência e rótulos de óbitos */
function revLineChart(rows: { ano: number; taxa: number; obitos: number }[], ref: number, yMin: number, yMax: number): string {
  const W = 680, H = 430, PL = 58, PR = 28, PT = 34, PB = 42
  const iW = W - PL - PR, iH = H - PT - PB
  const xOf = (i: number) => PL + (rows.length === 1 ? iW / 2 : i / (rows.length - 1) * iW)
  const yOf = (v: number) => PT + iH - ((v - yMin) / (yMax - yMin)) * iH
  const line = rows.map((r, i) => `${xOf(i)},${yOf(r.taxa)}`).join(' ')
  const grid = [0, 0.2, 0.4, 0.6, 0.8, 1].map(f => {
    const v = yMin + (yMax - yMin) * f, y = yOf(v)
    return `<line x1="${PL}" x2="${W - PR}" y1="${y}" y2="${y}" stroke="#e8e3d8" stroke-width="1"/><text x="${PL - 8}" y="${y + 4}" text-anchor="end" font-size="12.5" fill="#8a9ab0">${v.toFixed(0)}</text>`
  }).join('')
  const refY = yOf(ref)
  const refLine = `<line x1="${PL}" x2="${W - PR}" y1="${refY}" y2="${refY}" stroke="#e8650a" stroke-width="2.5" stroke-dasharray="9,6"/><text x="${PL + 10}" y="${refY - 8}" font-size="13" font-weight="600" fill="#e8650a">referência global &lt;${ref}/100 mil NV</text>`
  const nodes = rows.map((r, i) => {
    const x = xOf(i), y = yOf(r.taxa)
    const last = i === rows.length - 1
    const anchor = i === 0 ? 'start' : last ? 'end' : 'middle'
    return `${last ? `<circle cx="${x}" cy="${y}" r="11" fill="#C2185B"/>` : `<circle cx="${x}" cy="${y}" r="7.5" fill="#0E7C86"/>`}
      <text x="${x}" y="${y - 28}" text-anchor="${anchor}" font-size="17" font-weight="800" fill="var(--ink)">${r.taxa.toFixed(1).replace('.', ',')}</text>
      <text x="${x}" y="${y - 11}" text-anchor="${anchor}" font-size="14" fill="#5d6b7e">${r.obitos} óbitos</text>`
  }).join('')
  const xLabels = rows.map((r, i) => `<text x="${xOf(i)}" y="${H - 10}" text-anchor="middle" font-size="15" font-weight="700" fill="var(--ink)">${r.ano}</text>`).join('')
  return `<div style="background:#fff;border:1px solid var(--line);border-radius:10px;padding:24px 24px 12px">
    <p style="text-align:center;font-family:'Bricolage Grotesque',sans-serif;font-size:20px;font-weight:800;color:var(--navy);margin-bottom:10px">Piauí: Razão de mortalidade materna por 100 mil nascidos vivos</p>
    <svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;display:block;overflow:visible">
      ${grid}
      <text transform="translate(16 ${PT + iH / 2}) rotate(-90)" text-anchor="middle" font-size="13" font-weight="600" fill="#5d6b7e">Óbitos por 100 mil nascidos vivos</text>
      <polyline points="${line}" fill="none" stroke="#0E7C86" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>
      ${refLine}${nodes}${xLabels}
    </svg></div>`
}

/* barras verticais da revista: cor por categoria, rótulo de valor + óbitos, linha de referência */
function revBarsV(rows: { label: string; valor: number; obitos: number; color: string }[], ref: number, title: string): string {
  const W = 680, H = 360, PL = 58, PR = 24, PT = 38, PB = 48
  const iW = W - PL - PR, iH = H - PT - PB
  const yMax = Math.ceil(Math.max(...rows.map(r => r.valor), ref) / 40) * 40
  const yOf = (v: number) => PT + iH - (v / yMax) * iH
  const colW = iW / rows.length
  const barW = Math.min(colW * 0.52, 96)
  const grid: string[] = []
  for (let v = 0; v <= yMax; v += 20) grid.push(`<line x1="${PL}" x2="${W - PR}" y1="${yOf(v)}" y2="${yOf(v)}" stroke="#e8e3d8" stroke-width="1"/><text x="${PL - 8}" y="${yOf(v) + 4}" text-anchor="end" font-size="12.5" fill="#8a9ab0">${v}</text>`)
  const bars = rows.map((r, i) => {
    const cx = PL + colW * i + colW / 2, by = yOf(r.valor), bh = PT + iH - by
    return `<rect x="${cx - barW / 2}" y="${by}" width="${barW}" height="${bh}" rx="5" fill="${r.color}"/>
      <text x="${cx}" y="${by - 28}" text-anchor="middle" font-size="17" font-weight="800" fill="var(--ink)">${r.valor.toFixed(1).replace('.', ',')}</text>
      <text x="${cx}" y="${by - 11}" text-anchor="middle" font-size="14" fill="#5d6b7e">${r.obitos} óbito${r.obitos === 1 ? '' : 's'}</text>
      <text x="${cx}" y="${H - 16}" text-anchor="middle" font-size="15" font-weight="600" fill="var(--ink)">${esc(r.label)}</text>`
  }).join('')
  const refY = yOf(ref)
  const refLine = `<line x1="${PL}" x2="${W - PR}" y1="${refY}" y2="${refY}" stroke="#5d6b7e" stroke-width="1.5" stroke-dasharray="8,5"/><text x="${W - PR - 2}" y="${refY - 7}" text-anchor="end" font-size="12.5" fill="#5d6b7e">${ref}/100 mil NV</text>`
  return `<div style="background:#fff;border:1px solid var(--line);border-radius:10px;padding:24px 24px 12px">
    <p style="text-align:center;font-family:'Bricolage Grotesque',sans-serif;font-size:20px;font-weight:800;color:var(--navy);margin-bottom:10px">${esc(title)}</p>
    <svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;display:block;overflow:visible">${grid.join('')}<text transform="translate(16 ${PT + iH / 2}) rotate(-90)" text-anchor="middle" font-size="13" font-weight="600" fill="#5d6b7e">Óbitos por 100 mil nascidos vivos</text>${refLine}${bars}</svg></div>`
}

/* barras horizontais da revista (agrupamento de causas) */
function revBarsH(rows: { label: string; valor: number; color: string }[], title: string): string {
  const W = 680, PL = 224, PR = 44, PT = 18, rowH = 42, gap = 13
  const H = PT + rows.length * (rowH + gap) + 34
  const iW = W - PL - PR
  const vMax = Math.max(...rows.map(r => r.valor), 1)
  const bars = rows.map((r, i) => {
    const y = PT + i * (rowH + gap)
    const bw = (r.valor / vMax) * iW
    return `<text x="${PL - 14}" y="${y + rowH / 2 + 5}" text-anchor="end" font-size="13.5" fill="var(--ink)">${esc(r.label)}</text>
      <rect x="${PL}" y="${y}" width="${bw}" height="${rowH}" rx="5" fill="${r.color}"/>
      <text x="${PL + bw + 14}" y="${y + rowH / 2 + 6}" font-size="17" font-weight="800" fill="var(--ink)">${r.valor}</text>`
  }).join('')
  const axisY = PT + rows.length * (rowH + gap)
  const ticks = [0, 1, 2, 3].filter(t => t <= vMax).map(t => {
    const x = PL + (t / vMax) * iW
    return `<line x1="${x}" x2="${x}" y1="${PT}" y2="${axisY}" stroke="#eee7db" stroke-width="1"/><text x="${x}" y="${axisY + 18}" text-anchor="middle" font-size="12" fill="#8a9ab0">${t}</text>`
  }).join('')
  return `<div style="background:#fff;border:1px solid var(--line);border-radius:10px;padding:24px 24px 14px">
    <p style="text-align:center;font-family:'Bricolage Grotesque',sans-serif;font-size:20px;font-weight:800;color:var(--navy);margin-bottom:14px">${esc(title)}</p>
    <svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;display:block;overflow:visible">${ticks}${bars}<text x="${PL + iW / 2}" y="${axisY + 32}" text-anchor="middle" font-size="12.5" fill="#8a9ab0">número de óbitos</text></svg></div>`
}

/* card de passo (largura igual entre todos — flex:1); as setas vão ENTRE os cards */
function revCard(n: number, color: string, titulo: string, texto: string): string {
  return `<div style="flex:1;min-width:0;min-height:104px;background:#fff;border:1px solid var(--line);border-radius:14px;padding:13px 12px">
    <span style="width:28px;height:28px;border-radius:50%;background:${color};color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;margin-bottom:7px">${n}</span>
    <h4 style="margin:0 0 5px;font-family:'Bricolage Grotesque',sans-serif;font-weight:800;font-size:13.5px;line-height:1.2;color:var(--ink)">${esc(titulo)}</h4>
    <p style="margin:0;font-size:12px;color:var(--muted);line-height:1.45">${esc(texto)}</p>
  </div>`
}
function revArrow(color: string): string {
  return `<div style="flex-shrink:0;display:flex;align-items:center;color:${color}">${iic('move-right', 24)}</div>`
}

export function buildRevistaMaternaHtml(opts?: { mesAno?: string; dataGeracao?: string; corte?: string; variant?: 'pactos' | 'pi' }): string {
  const mesAno = opts?.mesAno ?? 'Junho/2026'
  const corte = opts?.corte ?? '09/06/2026'
  const variant = opts?.variant ?? 'pactos'
  const foot = `Mortalidade materna no Piauí · dados parciais até ${corte}`
  const P = { navy: '#18406e', teal: '#0E9DB8', pink: '#C2185B', orange: '#e8650a', purple: '#9d4cb3', green: '#10956d', salmon: '#F16A6A' }

  /* ── dados editoriais (revista) ── */
  const trend = [
    { ano: 2022, taxa: 87.5, obitos: 37 },
    { ano: 2023, taxa: 54.6, obitos: 23 },
    { ano: 2024, taxa: 88.6, obitos: 35 },
    { ano: 2025, taxa: 61.4, obitos: 25 },
    { ano: 2026, taxa: 81.9, obitos: 12 },
  ]
  const macro = [
    { label: 'Litoral', valor: 139.1, obitos: 4, color: P.pink },
    { label: 'Cerrados', valor: 98.9, obitos: 3, color: P.orange },
    { label: 'Meio Norte', valor: 60.4, obitos: 4, color: P.teal },
    { label: 'Semiárido', valor: 47.1, obitos: 1, color: P.purple },
  ]
  const causas = [
    { label: 'Doenças clínicas maternas', valor: 3, color: P.navy },
    { label: 'Infecção/sepse/ITU', valor: 2, color: P.pink },
    { label: 'Hipertensão/eclâmpsia', valor: 2, color: P.orange },
    { label: 'Causa obstétrica não especificada', valor: 2, color: P.purple },
    { label: 'Hemorragia pós-parto', valor: 1, color: P.teal },
    { label: 'Gravidez ectópica/aborto', valor: 1, color: P.green },
    { label: 'Complicação do parto', valor: 1, color: P.salmon },
  ]

  const kpi = (ac: string, k: string, v: string, c: string) => `<div class="destaque" style="--ac:${ac}"><div class="k">${k}</div><div class="v">${v}</div><div class="c">${c}</div></div>`
  const card = (accent: string, titulo: string, inner: string) => `<div class="alerta" style="border-left:6px solid ${accent};padding:18px 22px"><div style="min-width:0"><h4 style="font-family:'Bricolage Grotesque',sans-serif;font-size:17px;color:var(--ink);margin-bottom:8px">${esc(titulo)}</h4>${inner}</div></div>`
  const li = (items: string[], color: string) => `<ul style="list-style:none;margin:0;padding:0">${items.map(t => `<li style="position:relative;padding-left:18px;margin:6px 0;font-size:13.5px;color:var(--ink);line-height:1.45"><span style="position:absolute;left:0;top:6px;width:8px;height:8px;border-radius:50%;background:${color}"></span>${esc(t)}</li>`).join('')}</ul>`

  const pi = variant === 'pi'
  const rt = (s: string) => `<div class="page-topbar"><span class="l">${pi ? `<img class="topbar-icon" src="/Logo%20Piau%C3%AD%20Primeira%20Inf%C3%A2ncia%202/PNG/PPI_Icone.png" alt="PPI"/>` : ''}Relatório Técnico-Editorial ${pi ? '· Piauí Primeira Infância' : '· Pacto pelas Crianças'}</span><span class="r">${esc(mesAno)}</span></div>${pi ? '<div class="brand-strip"></div>' : ''}${s}`
  const rf = pi
    ? `<div class="page-footer">
        <span class="wordmark">Piauí Primeira Infância</span>
        <span class="right"><span class="progress-row">${PAGINA_MARK}</span><span class="url">primeirainfancia.pi.gov.br · @piauiprimeirainfancia</span></span>
      </div><div class="brand-strip"></div>`
    : `<div class="page-footer"><span>${esc(foot)}</span><span class="right">primeirainfancia.pi.gov.br</span></div>`

  return numerarPaginas(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Mortalidade Materna no Piauí — Alerta 2026</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,500;12..96,600;12..96,700;12..96,800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;1,9..144,400;1,9..144,500&display=swap" rel="stylesheet">
<style>${STYLE}</style></head><body class="${pi ? 'theme-pi ' : ''}m22">

${defsPi(variant)}

${pi ? `
<!-- CAPA (revista · Primeira Infância): mesmo arquétipo de revista (pill, título
     centralizado, medalhão), adaptado à capa clara — fundo branco com halos,
     marca d'água do mapa em grafo e faixa de marca recuada no pé. -->
<div class="page"><div class="capa" style="padding:56px 60px 0">
  <div class="capa-watermark-map"><svg viewBox="0 0 660 800" xmlns="http://www.w3.org/2000/svg"><use href="#ppi-map-graph"></use></svg></div>

  <div style="position:relative;z-index:2"><span style="display:inline-block;background:var(--navy);color:#fff;font-family:'Bricolage Grotesque',sans-serif;font-weight:800;font-size:13px;letter-spacing:.08em;padding:9px 22px;border-radius:999px">PIAUÍ PRIMEIRA INFÂNCIA</span></div>

  <div style="position:relative;z-index:2;text-align:center;margin-top:64px">
    <h1 style="font-family:'Bricolage Grotesque',sans-serif;font-weight:800;font-size:44px;line-height:1.12;margin:0 auto;max-width:740px;letter-spacing:-.8px;background:linear-gradient(100deg,var(--navy) 25%,var(--purple) 60%,var(--pink) 90%);-webkit-background-clip:text;background-clip:text;color:transparent">Relatório técnico do Programa Piauí Primeira Infância</h1>
    <p style="font-family:'Bricolage Grotesque',sans-serif;font-weight:800;font-size:19px;color:var(--orange);margin:30px 0 8px">Mortalidade materna no Piauí | dados parciais até ${esc(corte)}</p>
  </div>

  <!-- ícone solto (sem medalhão): no fundo claro a logo colorida já se sustenta -->
  <div style="position:relative;z-index:2;flex:1;display:flex;align-items:center;justify-content:center">
    <img src="/Logo%20Piau%C3%AD%20Primeira%20Inf%C3%A2ncia%202/PNG/PPI_Icone.png" alt="Piauí Primeira Infância" style="height:360px;width:auto;display:block;filter:drop-shadow(0 18px 34px rgba(20,35,60,.12))"/>
  </div>

  <div style="position:relative;z-index:2;text-align:center;font-size:13px;color:var(--muted);padding-bottom:26px">Versão editorial para reunião técnica | dados atualizados até ${esc(corte)}</div>
  <div class="brand-strip"></div>
</div></div>
` : `
<!-- CAPA (revista · selo Pacto) -->
<div class="page" style="background:#18315a"><div class="capa" style="padding:56px 60px;background:#18315a;color:#fff">
  <!-- círculos decorativos -->
  <div style="position:absolute;top:-70px;left:-120px;width:330px;height:330px;border-radius:50%;background:#31648f;opacity:.75"></div>
  <div style="position:absolute;top:110px;right:-150px;width:450px;height:450px;border-radius:50%;background:#3a6392;opacity:.7"></div>
  <div style="position:absolute;bottom:-160px;left:-90px;width:350px;height:350px;border-radius:50%;background:#1f8a80;opacity:.72"></div>
  <div style="position:absolute;bottom:-120px;right:-70px;width:300px;height:300px;border-radius:50%;background:#1f8a80;opacity:.68"></div>

  <!-- pill topo -->
  <div style="position:relative;z-index:2"><span style="display:inline-block;background:#e9c84a;color:#18315a;font-family:'Bricolage Grotesque',sans-serif;font-weight:800;font-size:13px;letter-spacing:.08em;padding:9px 22px;border-radius:999px">PACTO PELAS CRIANÇAS DO PIAUÍ</span></div>

  <!-- título centralizado -->
  <div style="position:relative;z-index:2;text-align:center;margin-top:64px">
    <h1 style="font-family:'Bricolage Grotesque',sans-serif;font-weight:800;font-size:44px;line-height:1.12;margin:0 auto;max-width:740px;color:#fff">Relatório técnico do Pacto pelas Crianças com dados coletados no Programa Piauí Primeira Infância</h1>
    <p style="font-family:'Bricolage Grotesque',sans-serif;font-weight:800;font-size:19px;color:#e9c84a;margin:30px 0 8px">Mortalidade materna no Piauí | dados parciais até ${esc(corte)}</p>
  </div>

  <!-- selo centralizado (logo colorida em medalhão branco) -->
  <div style="position:relative;z-index:2;flex:1;display:flex;align-items:center;justify-content:center">
    <div style="width:340px;height:340px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center">
      <img src="/logo-pacto-colorida.png" alt="Pacto pelas Crianças do Piauí — Primeira infância é para vida toda" style="width:288px;height:auto;display:block"/>
    </div>
  </div>

  <!-- rodapé -->
  <div style="position:relative;z-index:2;text-align:center;font-size:13px;color:#9fb0c8">Versão editorial para reunião técnica | dados atualizados até ${esc(corte)}</div>
</div></div>
`}

<!-- 02 · O ALERTA EM UMA PÁGINA -->
<div class="page">${rt(sec('1', C.gold, 'Síntese', 'Sumário executivo do alerta epidemiológico', 'A razão de mortalidade materna parcial de 2026 apresenta elevação e requer resposta assistencial imediata.'))}
  <div class="section-body fill">
    <div class="destaque-grid">
      ${kpi(P.pink, 'Razão de mortalidade materna 2026*', '81,9', 'óbitos por 100 mil nascidos vivos')}
      ${kpi(P.orange, 'Óbitos 2026*', '12', `até ${corte}`)}
      ${kpi(P.teal, 'Nascidos vivos*', '14.651', 'SINASC parcial')}
      ${kpi(P.purple, 'Variação', '+33,3%', 'Razão de 61,4 para 81,9')}
    </div>
    ${card(P.pink, 'Leitura para decisão', `<p style="font-size:13.5px;color:var(--ink);line-height:1.5;margin-bottom:10px">O dado de 2026 não deve esperar o fechamento anual. Mesmo parcial, a razão de mortalidade materna já ultrapassa o patamar de 2025 e sinaliza necessidade de ação rápida, com foco na rede regional, no pré-natal, no alto risco e nas urgências obstétricas.</p>${li(['Reduzir vazios assistenciais nos hospitais regionais.', 'Garantir resposta de especialista em tempo oportuno.', 'Padronizar protocolos para causas evitáveis.', 'Monitorar semanalmente óbitos e near miss.'], P.pink)}`)}
    ${card(P.teal, 'Resposta integrada', `<p style="font-size:13.5px;color:var(--ink);line-height:1.5;margin:0">A resposta assistencial combina vigilância, estratificação de risco, atenção básica, teleobstetrícia de urgência, Piauí Saúde Digital para alto risco e acompanhamento puerperal.</p>`)}
    <div class="alerta amarelo"><div class="alerta-icon">${icon('info')}</div><div><h4>Mensagem central</h4><p>Transformar dados preocupantes em cuidado real: identificar risco, agir antes do agravamento, reduzir atrasos de decisão e aproximar especialistas das equipes regionais.</p></div></div>
  </div>
  ${rf}
</div>

<!-- 03 · A CURVA VOLTOU A SUBIR -->
<div class="page">${rt(sec('2', C.teal, 'Tendência', 'Evolução temporal da razão de mortalidade materna (2022–2026)', 'Após redução em 2025, a razão de mortalidade materna parcial de 2026 retorna a patamar elevado.'))}
  <div class="section-body fill">
    <div class="note" style="margin-bottom:14px">${iic('info')}A razão de mortalidade materna expressa o número de óbitos maternos para cada <strong>100 mil nascidos vivos</strong> no período. A referência global recomendada é inferior a 70/100 mil NV.</div>
    ${revLineChart(trend, 70, 40, 100)}
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:18px">
      ${card(P.teal, 'Sinal precoce', `<p style="font-size:13px;color:var(--muted);margin:0;line-height:1.45">O ano ainda é parcial, mas o indicador já ultrapassa o valor de 2025.</p>`)}
      ${card(P.pink, 'Magnitude', `<p style="font-size:13px;color:var(--muted);margin:0;line-height:1.45">12 óbitos maternos registrados até ${corte}.</p>`)}
      ${card(P.orange, 'Resposta', `<p style="font-size:13px;color:var(--muted);margin:0;line-height:1.45">A prioridade é encurtar o tempo entre risco, decisão e tratamento.</p>`)}
    </div>
  </div>
  ${rf}
</div>

<!-- 04 · ONDE A REDE PRECISA OLHAR PRIMEIRO -->
<div class="page">${rt(sec('3', C.orange, 'Territórios', 'Distribuição regional da razão de mortalidade materna parcial', 'Em 2026, Litoral e Cerrados apresentam as maiores razões parciais de mortalidade materna.'))}
  <div class="section-body fill">
    ${revBarsV(macro, 70, 'Razão de mortalidade materna parcial em 2026 por macrorregião')}
    <div class="destaque-grid">
      ${macro.map(m => kpi(m.color, m.label, m.valor.toFixed(1).replace('.', ','), `${m.obitos} óbito${m.obitos === 1 ? '' : 's'}`)).join('')}
    </div>
    <div class="alerta azul" style="margin-top:6px"><div class="alerta-icon">${icon('info')}</div><div><h4>Nota de interpretação</h4><p>Macrorregiões com menor quantidade de nascidos vivos podem apresentar razão de mortalidade materna elevada com poucos óbitos. Por isso, a gestão deve combinar três leituras: a razão de mortalidade materna, o número absoluto de óbitos e a capacidade local de resposta assistencial.</p></div></div>
  </div>
  ${rf}
</div>

<!-- 05 · O QUE ESTÁ POR TRÁS DOS ÓBITOS -->
<div class="page">${rt(sec('4', C.pink, 'Causas', 'Distribuição das causas dos óbitos maternos', 'Agrupamento preliminar das causas em 2026, antes da conclusão de todas as investigações.'))}
  <div class="section-body fill">
    ${revBarsH(causas, 'Óbitos maternos 2026: agrupamento provável das causas')}
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px">
      ${card(P.navy, 'Doenças clínicas maternas', `<p style="font-size:13px;color:var(--muted);margin:0;line-height:1.45">Integração com cardiologia, endocrinologia, neurologia e pneumologia para gestantes clínicas complexas.</p>`)}
      ${card(P.teal, 'Infecção / sepse / ITU', `<p style="font-size:13px;color:var(--muted);margin:0;line-height:1.45">Protocolo de sepse materna, antibioticoterapia em até 1 hora após suspeita, rastreamento e tratamento oportuno de ITU e protocolo para pielonefrite.</p>`)}
      ${card(P.pink, 'Hipertensão / eclâmpsia', `<p style="font-size:13px;color:var(--muted);margin:0;line-height:1.45">Kit eclâmpsia, sulfato de magnésio, anti-hipertensivos e teleobstetrícia para PA grave.</p>`)}
      ${card(P.orange, 'Hemorragia / parto', `<p style="font-size:13px;color:var(--muted);margin:0;line-height:1.45">Estratificação de risco hemorrágico, uterotônicos, ácido tranexâmico e rota de sangue.</p>`)}
    </div>
  </div>
  ${rf}
</div>

<!-- 06 · FLUXO ASSISTENCIAL: TELEOBSTETRÍCIA DE URGÊNCIA -->
<div class="page">${rt(sec('5', C.teal, 'Fluxo', 'Fluxo assistencial: teleobstetrícia de urgência', 'Para gestante ou puérpera atendida em hospital regional com sinais de gravidade ou gatilho clínico.'))}
  <div class="section-body fill">
    ${card(P.teal, 'Rede de urgência obstétrica', `<p style="font-size:13.5px;color:var(--ink);line-height:1.5;margin:0">Gestantes em situação de urgência ou emergência devem procurar os hospitais regionais de referência. Nesses serviços, a equipe clínica pode acionar a plataforma Piauí Primeira Infância e realizar teleatendimento com obstetra de plantão 24 horas para orientação do manejo, estabilização e transferência.</p>`)}
    <div style="display:flex;align-items:stretch;gap:8px;margin:10px 0">
      ${revCard(1, P.teal, 'Entrada e triagem', 'Sinais vitais, idade gestacional, comorbidades, queixa e sinais de risco.')}
      ${revArrow(P.teal)}
      ${revCard(2, P.orange, 'Gatilho clínico', 'PA grave, sangramento, sepse, dispneia, dor torácica, choque ou alteração neurológica.')}
      ${revArrow(P.orange)}
      ${revCard(3, P.teal, 'Aciona obstetra', 'Teleobstetrícia 24h com equipe local, regulação e registro padronizado.')}
      ${revArrow(P.teal)}
      ${revCard(4, P.orange, 'Estabiliza e decide', 'Medicação, exames, sangue, antibiótico, transferência segura e decisão de destino.')}
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px">
      ${card(P.navy, 'Objetivo operacional', `<p style="font-size:13px;color:var(--muted);margin:0;line-height:1.45">Reduzir o vazio assistencial regional e encurtar o tempo entre identificação do risco, decisão terapêutica, estabilização, regulação e acesso ao serviço de referência.</p>`)}
      ${card(P.pink, 'Checklist mínimo antes de transferir', li(['Acesso venoso e sinais vitais seriados', 'Medicação de estabilização conforme síndrome', 'Exames mínimos e avaliação de sangue/rota', 'Regulação com destino pactuado', 'Contrarreferência para a Atenção Primária à Saúde após alta'], P.pink))}
    </div>
    <div style="background:#0d2444;color:#fff;border-radius:14px;padding:12px 22px;margin-top:8px">
      <h4 style="font-family:'Bricolage Grotesque',sans-serif;font-size:15px;font-weight:800;margin-bottom:7px">Gatilhos obrigatórios de teleobstetrícia</h4>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px 18px">
        ${['Hipertensão grave', 'Pré-eclâmpsia/eclâmpsia', 'Cefaleia/alteração neurológica', 'Dor torácica/dispneia', 'Sangramento', 'Choque', 'Parto iminente de alto risco', 'Suspeita de gravidez ectópica', 'Sepse/infecção grave', 'Diabetes descompensado', 'Dor abdominal grave', 'Necessidade de transferência']
          .map(t => `<div style="display:flex;align-items:flex-start;gap:8px;font-size:12.5px;color:#e4ebf5"><span style="flex-shrink:0;width:7px;height:7px;border-radius:50%;background:#f0a92e;margin-top:5px"></span>${t}</div>`).join('')}
      </div>
    </div>
  </div>
  ${rf}
</div>

<!-- 07 · AMBULATÓRIO DIGITAL DE ALTO RISCO -->
<div class="page">${rt(sec('6', C.purple, 'Alto risco', 'Ambulatório digital de alto risco', 'A gestante de alto risco não deve permanecer sem avaliação especializada enquanto aguarda o serviço de referência.'))}
  <div class="section-body fill">
    ${card(P.purple, 'Critério assistencial para gestantes de alto risco', li([
      'Toda gestante classificada como alto risco deve ter teleconsulta pelo Piauí Saúde Digital em até 72 horas.',
      'Gestantes de risco habitual em condições especiais devem ser avaliadas em até 7 dias.',
      'A conduta da teleconsulta deve orientar seguimento, exames pendentes, sinais de alarme e destino assistencial.',
    ], P.purple))}
    <div style="display:flex;align-items:stretch;gap:8px;margin:10px 0">
      ${revCard(1, P.orange, 'Estratifica', 'Atenção Primária à Saúde/hospital registra risco na caderneta ou prontuário.')}
      ${revArrow(P.orange)}
      ${revCard(2, P.purple, 'Fila única', 'Gestantes de alto risco entram em fila regulada e transparente.')}
      ${revArrow(P.purple)}
      ${revCard(3, P.orange, 'Teleconsulta', 'Obstetra orienta plano de cuidado enquanto aguarda referência.')}
      ${revArrow(P.orange)}
      ${revCard(4, P.purple, 'Busca ativa', 'Faltosas e puérperas de risco com alertas D1, D3, D7 e D42.')}
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px">
      ${card(P.orange, 'Quem priorizar', li(['Hipertensão, pré-eclâmpsia precoce ou HELLP', 'Diabetes prévio ou insulinodependente', 'Cardiopatia, doença respiratória ou renal', 'Pielonefrite, infecção grave ou sepse prévia', 'Placenta prévia/acretismo, anemia grave', 'História de óbito fetal ou puérpera de risco'], P.orange))}
      ${card(P.teal, 'Produto esperado da teleconsulta', `<p style="font-size:13.5px;color:var(--ink);line-height:1.5;margin-bottom:10px">Plano individual de cuidado: exames pendentes, medicações, sinais de alarme, maternidade de referência, rota de transporte, data da próxima avaliação e responsabilidade da Atenção Primária à Saúde.</p><p style="font-size:13px;color:var(--muted);margin:0;border-top:2px solid ${P.teal};padding-top:8px">Indicador de processo: proporção de gestantes de alto risco com teleconsulta no prazo definido.</p>`)}
    </div>
  </div>
  ${rf}
</div>

<!-- 08 · PRÉ-NATAL FORTE, Atenção Primária à Saúde PREPARADA -->
<div class="page">${rt(sec('7', C.green, 'Atenção básica', 'Pré-natal oportuno e Atenção Primária à Saúde preparada', 'A redução da mortalidade materna requer risco identificado, acompanhamento longitudinal e equipes capacitadas.'))}
  <div class="section-body fill">
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px">
      ${card(P.teal, 'Mínimo de 7 consultas pré-natais', `<p style="font-size:13px;color:var(--muted);margin:0;line-height:1.45">Acompanhamento mais próximo, com registro do risco, sinais de alarme, exames e plano de parto/referência.</p>`)}
      ${card(P.pink, 'Educação continuada das equipes', `<p style="font-size:13px;color:var(--muted);margin:0;line-height:1.45">Capacitação permanente das equipes de atenção básica para manejo inicial, sinais de gravidade, protocolos e uso dos fluxos digitais.</p>`)}
      ${card(P.orange, 'Busca ativa de faltosas', `<p style="font-size:13px;color:var(--muted);margin:0;line-height:1.45">Alertas para ausência em consulta, exames pendentes, puerpério de risco e gestantes sem consulta em tempo adequado.</p>`)}
      ${card(P.purple, 'Integração Atenção Primária à Saúde · regional · referência', `<p style="font-size:13px;color:var(--muted);margin:0;line-height:1.45">Linha de cuidado com responsabilidades claras, contrarreferência após alta e seguimento puerperal em D7 e D42.</p>`)}
    </div>
    <div class="alerta verde" style="margin-top:16px"><div class="alerta-icon">${icon('clipboard-list')}</div><div><h4>Aplicação prática na rede</h4>${li(['Toda gestante com risco identificado recebe plano de cuidado e data da próxima avaliação.', 'A UBS acompanha faltas, exames pendentes, pressão arterial, sinais de alarme e puerpério.', 'As equipes regionais utilizam protocolos padronizados para hipertensão, hemorragia, sepse e causas clínicas.', 'A gestante de alto risco é inserida em teleconsulta enquanto aguarda o serviço de referência.'], P.green)}</div></div>
  </div>
  ${rf}
</div>

<!-- 09 · PROTOCOLOS POR CAUSA DE ÓBITO -->
<div class="page">${rt(sec('8', C.pink, 'Protocolos', 'Protocolos por causa de óbito', 'A resposta precisa ser clínica, operacional e mensurável.'))}
  <div class="section-body fill">
    ${[
      { c: P.pink, t: 'Hipertensão / eclâmpsia', a: ['Kit eclâmpsia em todos os regionais', 'Sulfato de magnésio e anti-hipertensivos disponíveis', 'Teleobstetrícia obrigatória para PA grave', 'Consulta puerperal precoce para hipertensas'], ind: ['% unidades com MgSO4', 'Tempo PA grave → tratamento', '% gatilhos com teleobstetrícia'] },
      { c: P.orange, t: 'Hemorragia / parto', a: ['Estratificação de risco hemorrágico', 'Kit hemorragia e uterotônicos', 'Ácido tranexâmico quando indicado', 'Rota de sangue e transferência segura'], ind: ['Tempo diagnóstico → uterotônico/TXA', 'Disponibilidade de sangue', 'Adesão ao checklist'] },
      { c: P.teal, t: 'Infecção / sepse / ITU', a: ['Protocolo de sepse materna', 'Antibioticoterapia em até 1 hora após suspeita', 'Rastreamento e tratamento oportuno de ITU', 'Protocolo para pielonefrite e infecção puerperal'], ind: ['Tempo suspeita → antibiótico', '% protocolo completo', '% ITU tratada'] },
    ].map(g => `<div class="alerta" style="border-left:5px solid ${g.c}"><div style="display:grid;grid-template-columns:1.4fr 1fr;gap:18px;min-width:0;width:100%"><div><h4 style="font-family:'Bricolage Grotesque',sans-serif;font-size:16px;color:var(--ink);margin-bottom:8px">${g.t}</h4><p style="font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin-bottom:4px">Ações assistenciais</p>${li(g.a, g.c)}</div><div style="background:#f7f8fb;border-radius:10px;padding:12px 14px"><p style="font-size:13px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:var(--navy);margin-bottom:4px">Indicadores</p>${li(g.ind, g.c)}</div></div></div>`).join('')}
    <div class="alerta azul" style="margin-top:4px"><div class="alerta-icon">${icon('info')}</div><div><h4>Causas clínicas e causas não especificadas</h4><p>Cardiopatias, diabetes, doenças respiratórias, causas O95/não especificadas e eventos sentinela devem gerar investigação estruturada e revisão do percurso assistencial, com classificação de evitabilidade e dos três atrasos.</p></div></div>
  </div>
  ${rf}
</div>

<!-- 10 · LINHA DE CUIDADO MATERNO-INFANTIL -->
<div class="page">${rt(sec('9', C.teal, 'Linha de cuidado', 'Linha de cuidado materno-infantil', 'Da identificação precoce ao cuidado especializado: um fluxo único, regionalizado e monitorado.'))}
  <div class="section-body fill">
    <div style="position:relative;padding-left:8px">
      ${[
        { c: P.teal, t: '1. Identificação na Atenção Primária à Saúde', d: 'Cadastro, pré-natal, estratificação de risco, exames e sinais de alarme.' },
        { c: P.pink, t: '2. Acompanhamento próximo', d: 'Mínimo de 7 consultas pré-natais, busca ativa de faltosas e plano de cuidado.' },
        { c: P.orange, t: '3. Alto risco no Piauí Saúde Digital', d: 'Alto risco em até 72 horas; risco habitual em condições especiais em até 7 dias.' },
        { c: P.purple, t: '4. Urgência no hospital regional', d: 'Gatilho clínico, estabilização e teleobstetrícia 24h com obstetra de plantão.' },
        { c: P.green, t: '5. Referência e contrarreferência', d: 'Transferência segura quando indicada, alta com plano e retorno à Atenção Primária à Saúde/puerpério.' },
      ].map((s, i, arr) => `<div style="display:flex;gap:20px;align-items:stretch;margin-bottom:${i === arr.length - 1 ? 0 : 26}px">
        <div style="flex-shrink:0;display:flex;flex-direction:column;align-items:center;width:42px"><span style="width:40px;height:40px;border-radius:50%;background:${s.c};color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px">${i + 1}</span>${i === arr.length - 1 ? '' : `<span style="flex:1;width:3px;background:${s.c}30;margin:4px 0"></span>`}</div>
        <div style="flex:1;background:#fff;border:1px solid var(--line);border-radius:14px;padding:20px 26px"><h4 style="font-family:'Bricolage Grotesque',sans-serif;font-size:18px;color:var(--ink);margin:0 0 5px">${esc(s.t)}</h4><p style="margin:0;font-size:14.5px;color:var(--muted);line-height:1.5">${esc(s.d)}</p></div>
      </div>`).join('')}
    </div>
    <div class="alerta azul" style="margin-top:16px"><div class="alerta-icon">${icon('target')}</div><div><h4>Princípio operacional</h4><p>Cada etapa deve gerar registro, indicador e responsabilidade definida. O cuidado não termina na transferência: retorna à Atenção Primária à Saúde com plano de acompanhamento e vigilância puerperal.</p></div></div>
  </div>
  ${rf}
</div>

<!-- 11 · SÍNTESE DAS MEDIDAS ASSISTENCIAIS -->
<div class="page">${rt(sec('10', C.gold, 'Síntese', 'Síntese das medidas assistenciais', 'Conjunto de ações apresentadas à Secretaria de Saúde para resposta imediata à mortalidade materna em 2026.'))}
  <div class="section-body fill">
    <div class="carta"><div class="carta-accent"></div>
      <h3>${variant === 'pi' ? 'Carta de recomendação - Piauí Primeira Infância' : 'Carta de recomendação - Pacto pelas Crianças do Piauí'}</h3>
      <p class="sub-carta">Conjunto de ações apresentadas à Secretaria de Saúde para resposta imediata à mortalidade materna em 2026 · Coordenação: ${variant === 'pi' ? 'PPI' : 'Isabel Fonteles'}</p>
      <ul class="carta-lista">
        <li>Garantir teleconsulta pelo Piauí Saúde Digital para toda gestante de alto risco em até 72 horas e gestante de risco habitual e situações especiais em até 7 dias.</li>
        <li>Organizar a rede de urgência: gestantes em urgência/emergência procuram hospitais regionais de referência.</li>
        <li>Permitir que o clínico acione, pela plataforma Piauí Primeira Infância, obstetra de plantão 24h para orientar tratamento, estabilização e transferência.</li>
        <li>Reforçar educação continuada para equipes da atenção básica e hospitais regionais.</li>
        <li>Assegurar mínimo de 7 consultas pré-natais e busca ativa de faltosas, puérperas e gestantes de risco.</li>
        <li>Estabelecer e monitorar protocolos para hipertensão/eclâmpsia, hemorragia, sepse/infecção, causas clínicas e puerpério.</li>
      </ul>
      <p style="font-family:'Fraunces',serif;color:rgba(255,255,255,.9);font-size:13px;line-height:1.5;margin-top:18px;padding-top:16px;border-top:1px solid rgba(255,255,255,.14)"><strong style="color:#fff">Formulação final —</strong> A resposta à mortalidade materna depende de integração entre atenção básica, hospitais regionais, regulação, teleobstetrícia, saúde digital e protocolos clínicos monitorados por indicadores semanais.</p>
      <div class="carta-assinatura">${variant === 'pi'
        ? '<div class="avatar">PI</div><div><strong>Piauí Primeira Infância</strong><span>Governo do Estado do Piauí</span></div>'
        : '<div class="avatar">IF</div><div><strong>Isabel Fonteles</strong><span>Coordenadora do Pacto pelas Crianças</span></div>'}</div>
    </div>
    <div class="fontes-box"><h4>Base de apoio</h4><ul><li>Planilhas SESAPI/SIM/SINASC Federal; dados de razão de mortalidade materna do Piauí e regiões 2022–2026; protocolos e materiais técnicos do Piauí Primeira Infância; Ministério da Saúde e OMS.</li></ul></div>
  </div>
  <div class="brand-strip" style="margin-top:auto"></div>
  ${rf}
</div>

</body></html>`)
}


/* ═══════════════════════════════════════════════════════════════════════════
   RELATÓRIO MENSAL — o relatório geral recortado por UM mês
   Mesmo design e mesma sequência de seções do geral, mas com os dados do mês
   (montados em src/lib/reportMensal.ts). Seções sem recorte mensal
   (mortalidade, vacinas, socioeconômico, carretinha, matrícula) não entram.
   Páginas montadas por blocos genéricos — cada seção do geral vira 1+ páginas.
   ═══════════════════════════════════════════════════════════════════════════ */
export interface MensalIndicador { label: string; serie: number[] }
export type MensalBloco =
  | { tipo: 'destaques'; itens: { k: string; v: number; c: string; cor: string }[] }
  | { tipo: 'barras'; titulo: string; itens: { label: string; n: number; cls?: string }[]; total?: number }
  | { tipo: 'tabela'; titulo: string; linhas: MensalIndicador[] }
  | { tipo: 'linha'; titulo: string; serie: number[]; cor: string; unidade: string }
  | { tipo: 'nota'; texto: string }
export interface MensalPagina {
  /** número da seção (páginas da mesma seção repetem o número) */
  num: string; kicker: string; titulo: string; sub: string; cor: string
  lead?: string; blocos: MensalBloco[]; fonte?: string
}
export interface MensalInput {
  municipio: string; escopo: 'municipal' | 'estadual'; mesorregiao: string; dataGeracao: string
  mesLabel: string; mesAno: string; mesAnteriorLabel: string
  /** rótulos "Abril/2026"… das séries; o último é o mês de referência */
  meses: string[]
  paginas: MensalPagina[]
}

export function buildReportMensalHtml(d: MensalInput, variant: 'pactos' | 'pi' = 'pactos'): string {
  const isEst = d.escopo === 'estadual'
  const nomeLocal = isEst ? 'Estado do Piauí' : d.municipio
  const tb = topbar({ municipio: nomeLocal, mesAno: d.mesAno }, variant)
  const cur = (i: MensalIndicador) => i.serie.at(-1) ?? 0
  const prev = (i: MensalIndicador) => i.serie.at(-2) ?? 0
  const varBadge = (i: MensalIndicador) => {
    if (!prev(i)) return '<span class="badge badge-gray">—</span>'
    const v = (cur(i) - prev(i)) / prev(i) * 100
    return `<span class="badge ${v >= 0 ? 'badge-green' : 'badge-red'}">${v >= 0 ? '+' : ''}${Math.round(v)}%</span>`
  }
  const bloco = (b: MensalBloco): string => {
    switch (b.tipo) {
      case 'destaques':
        return `<div class="destaque-grid" style="grid-template-columns:repeat(${b.itens.length},1fr);margin-bottom:26px">${b.itens.map(i => `<div class="destaque" style="--ac:${i.cor}"><div class="k">${esc(i.k)}</div><div class="v">${fmt(i.v)}</div><div class="c">${esc(i.c)}</div></div>`).join('')}</div>`
      case 'barras': {
        const total = b.total ?? b.itens.reduce((s, i) => s + i.n, 0)
        const max = Math.max(...b.itens.map(i => i.n), 1)
        const cls = ['', 'c-navy', 'c-yellow', 'c-purple', 'c-orange', 'c-pink']
        return `<p class="subsection-title">${esc(b.titulo)}</p><div class="bar-chart">${b.itens.map((i, k) => `${barRowFx({label: i.label, pct: total ? i.n / total * 100 : 0, value: i.n, width: w(i.n / max * 100), cls: i.cls ?? cls[k % cls.length]})}`).join('')}</div>`
      }
      case 'tabela':
        return `<p class="subsection-title">${esc(b.titulo)}</p><div class="table-wrap"><table>
          <thead><tr><th>Indicador</th><th>${esc(d.mesAnteriorLabel)}</th><th>${esc(d.mesLabel)}</th><th>Variação</th></tr></thead>
          <tbody>${b.linhas.map(r => `<tr><td>${esc(r.label)}</td><td class="num">${fmt(prev(r))}</td><td class="num"><strong>${fmt(cur(r))}</strong></td><td>${varBadge(r)}</td></tr>`).join('')}</tbody></table></div>`
      case 'linha':
        return `<p class="subsection-title">${esc(b.titulo)}</p>${lineChartLabels(b.serie.map((v, k) => ({ label: d.meses[k], value: v })), b.cor, b.unidade)}`
      case 'nota':
        return `<div class="note">${esc(b.texto)}</div>`
    }
  }

  const paginas = d.paginas.map(p => `
<div class="page">${tb}
  ${sec(p.num, p.cor, p.kicker, p.titulo, p.sub)}
  <div class="section-body">
    ${p.lead ? `<p class="lead">${p.lead}</p>` : ''}
    ${p.blocos.map(bloco).join('\n    ')}
    ${p.fonte ? `<div class="fontes-box"><h4>Fonte dos dados</h4><ul><li>${p.fonte}</li></ul></div>` : ''}
  </div>
  ${pageFooter(variant)}
</div>`).join('\n')

  return numerarPaginas(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Recorte de ${esc(d.mesLabel)} — ${esc(nomeLocal)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,500;12..96,600;12..96,700;12..96,800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600&display=swap" rel="stylesheet">
<style>${STYLE}</style></head><body class="${variant === 'pi' ? 'theme-pi ' : ''}m22">

${defsPi(variant)}

${capaHtml({
  variant,
  selo: `Relatório Mensal · ${isEst ? 'Estadual' : 'Municipal'}`,
  eyebrow: 'Recorte mensal',
  pre: nomeLocal,
  nome: d.mesAno.replace('/', ' '),
  tom: 'mensal',
  lead: 'Análise integrada do que a plataforma PPI registrou no mês — saúde, educação e assistência social —, comparada ao mês anterior.',
  meta: [
    { label: 'Período', valor: `Mês fechado de ${d.mesLabel}` },
    { label: isEst ? 'Abrangência' : 'Território', valor: d.mesorregiao },
    { label: 'Coordenação', valor: variant === 'pi' ? 'PPI' : 'Isabel Fonteles' },
  ],
  wordmark: variant === 'pi' ? 'Piauí Primeira Infância' : 'Pacto pelas Crianças',
  dataGeracao: d.dataGeracao,
})}
${paginas}
<script>${PAGINAR_JS}</script>
</body></html>`)
}

/* ═══════════════════════════════════════════════════════════════════════════
   RELATÓRIO CEARÁ — mesmo modelo visual, apenas com os dados disponíveis:
   nascidos vivos, mortalidade materna, mortalidade infantil e cobertura vacinal.
   Reaproveita STYLE, sec(), lineChart(), cards e helpers acima.
   ═══════════════════════════════════════════════════════════════════════════ */

export interface CeReportData {
  escopo: 'estadual' | 'municipal'
  local: string            // 'Ceará' ou nome do município
  mesAno: string
  dataGeracao: string
  // Nascidos vivos
  nascAnoRecente: number | null
  nascTotalRecente: number
  nascVariacao: number
  nascPorAno: { ano: number; total: number }[]
  nascPorCidade: { cidade: string; total: number }[]
  // Mortalidade materna
  matAnoRecente: number | null
  matMun: number; matObitos: number; matBrasil: number; matCeara: number | null
  matTendencia: 'up' | 'down' | 'neutral'; matTendLabel: string
  matPorAno: ReportMatPorAno[]
  // Mortalidade infantil
  infAnoRecente: number | null
  infMun: number; infBrasil: number; infCeara: number | null
  infPorAno: ReportMatPorAno[]
  infTable: ReportInfRow[]
  // Cobertura vacinal
  vacAno: number | string
  vacTotal: number
  vacAcima80: number
  vacinaGrupos: ReportVacinaGrupo[]
}

export function buildCeReportHtml(d: CeReportData, n: ReportNarrative): string {
  const isEst = d.escopo === 'estadual'
  /* Direção A (Fortaleza Inclusiva): paleta do logo Infância Viva — nascidos teal, mortalidade coral, vacinas azul, panorama amarelo */
  const C = { green: '#1887B6', purple: '#1EACB3', yellow: '#DC4850', orange: '#EA5F28', teal: '#EA5F28', gold: '#F3AC22', pink: '#DC4850', navy: '#1887B6', red: '#DC2626' }

  const topbarCe = `
    <div class="page-topbar">
      <img class="ce-logo" src="/fi/fi-logo-branca.png" alt="Fortaleza Inclusiva" />
      <span class="r">${esc(d.local)} · ${esc(d.mesAno)}</span>
    </div>`
  const footerCe = `
    <div class="page-footer">
      <span>Fortaleza Inclusiva</span>
      <span class="right">Relatório gerado por IA</span>
    </div>`

  /* comparativo Brasil × Ceará (× Município quando municipal) — exibe o ano em cada card */
  /* etiqueta "▼ x% abaixo do Brasil" (verde-água = melhor que o Brasil, coral = pior) */
  const vsBr = (br: number | null, mun: number | null) => {
    if (!br || mun == null) return ''
    const dif = Math.round(Math.abs(mun - br) / br * 100)
    return dif === 0 ? '' : `<div class="tag" style="background:${mun < br ? '#1EACB3' : '#DC4850'}">${mun < br ? '▼' : '▲'} ${dif}% ${mun < br ? 'abaixo' : 'acima'} do Brasil</div>`
  }

  const compCe = (br: number | null, ce: number | null, mun: number | null, unidade: string, ano: number | null) => {
    const yr = ano ? ` (${ano})` : ''
    return `
    <div class="comparativo comparativo-2">
      <div class="comp-card brasil"><div class="local">${iic('globe', 13)}Brasil${yr}</div><div class="taxa">${dec(br)}</div><div class="unidade">${unidade}</div></div>
      <div class="comp-card mun"><div class="local">${iic('building', 13)}${esc(d.local)}${yr}</div><div class="taxa">${dec(mun)}</div><div class="unidade">${unidade}</div>${vsBr(br, mun)}</div>
    </div>`
  }

  const nascCidadeRows = d.nascPorCidade.length
    ? d.nascPorCidade.map(r => `<tr><td>${esc(r.cidade)}</td><td class="num">${fmt(r.total)}</td></tr>`).join('')
    : `<tr><td colspan="2" style="text-align:center;color:var(--muted)">Sem dados por município</td></tr>`

  const infRows = d.infTable.length
    ? d.infTable.map(r => `<tr><td>${esc(r.grupo)}</td><td class="num">${fmt(r.obitos)}</td><td class="num">${fmt(r.evitaveis)}</td><td><span class="pc">${pct(r.pctEvit)}</span></td></tr>`).join('')
    : `<tr><td colspan="4" style="text-align:center;color:var(--muted)">Sem óbitos registrados no período</td></tr>`

  const vacGrupos = d.vacinaGrupos.map(g => {
    const cards = g.items.map(v => {
      const cls = (v.pct ?? 0) >= 80 ? 'verde' : 'laranja'
      const wPct = Math.min(100, Math.max(0, v.pct ?? 0))
      return `<div class="vacina-card ${cls}">
        <label>${esc(v.label)}</label>
        <div class="vacina-progress"><div class="fill" style="width:${wPct}%"></div></div>
        <div class="vacina-pct">${v.pct === null ? '—' : pct(v.pct)}<small>/${esc(String(d.vacAno))}</small></div>
      </div>`
    }).join('')
    return `<div class="vacina-grupo"><div class="vacina-grupo-titulo">${esc(g.titulo)}</div><div class="vacina-grid">${cards}</div></div>`
  }).join('')

  const insightCards = n.insights.slice(0, 3).map((ins, i) =>
    `<div class="insight-card"><div class="insight-num">${i + 1}</div><div><h4 data-editable>${esc(ins.titulo)}</h4><p data-editable>${esc(ins.texto)}</p></div></div>`
  ).join('')

  const cartaLis = n.cartaBullets.length
    ? n.cartaBullets.map(b => `<li data-editable>${esc(b)}</li>`).join('')
    : `<li data-editable>Os indicadores consolidados subsidiam o planejamento das ações de primeira infância em Fortaleza.</li>`

  const resumo = n.resumoExecutivo
    ? esc(n.resumoExecutivo)
    : `Este relatório consolida indicadores da primeira infância ${isEst ? 'do estado do Ceará' : `do município de ${esc(d.local)}`} — nascidos vivos, mortalidade materna e infantil (SIM/DATASUS) e cobertura vacinal (RNDS) — orientando a priorização de ações intersetoriais.`

  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Relatório — ${esc(d.local)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,500;12..96,600;12..96,700;12..96,800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;1,9..144,400;1,9..144,500&family=Baloo+2:wght@600;700;800&family=Nunito:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>${STYLE}</style><style>
/* ═══ Fortaleza Inclusiva · direção A (override do tema base) ═══ */
:root{--navy:#18406e;--green:#1EACB3;--green2:#118089;--green-bg:#e3f5f6;--purple:#1EACB3;--purple2:#118089;--purple-bg:#e3f5f6;--orange:#EA5F28;--yellow:#F3AC22;--pink:#DC4850}
.brand-strip{height:7px;background:linear-gradient(90deg,#1887B6 0 20%,#EA5F28 20% 40%,#1EACB3 40% 60%,#F3AC22 60% 80%,#DC4850 80% 100%)}
.page-topbar{background:linear-gradient(102deg,#009889 0%,#1EACB3 40%,#1887B6 100%);padding:9px 56px;height:44px}
.page-topbar .ce-logo{height:26px;display:block}.page-topbar .r{color:rgba(255,255,255,.92);font-weight:700;letter-spacing:1.4px}
.page-footer{position:relative;background:var(--paper);padding:15px 56px 20px}.page-footer span{color:var(--muted)}.page-footer .right{color:#9aa8b4}
.page-footer::after{content:'';position:absolute;left:0;right:0;bottom:0;height:7px;background:linear-gradient(90deg,#1887B6 0 20%,#EA5F28 20% 40%,#1EACB3 40% 60%,#F3AC22 60% 80%,#DC4850 80% 100%)}
.sec{background:transparent;border-top:0;padding:26px 56px 8px;gap:18px}.sec::after,.isection-num,.isection-star,.isection-pill{display:none}
.sec-num{width:54px;height:54px;border:0;background:var(--ac);color:#fff;font-size:20px;box-shadow:none}
.sec h2{color:var(--ink);font-size:27px;letter-spacing:-.6px}.sec p{color:var(--muted);font-size:12.5px}.sec-kicker{font-size:10.5px;letter-spacing:2.2px}
.sec-tx::after{content:'';display:block;width:70px;height:5px;border-radius:3px;background:linear-gradient(90deg,#F3AC22,#EA5F28);margin-top:10px}
.destaque::before{height:5px}.destaque::after,.stat-card.top-accent::before{display:none}
.stat-card::after{top:0;left:0;right:0;bottom:auto;width:auto;height:5px;border-radius:0}
.stat-card label,.stat-card .value,.stat-card .sub{padding-left:0}
.lead::first-letter{color:var(--green2)}
/* capa */
.cvA{position:relative;flex:1 0 auto;min-height:1123px;overflow:hidden;font-family:'Plus Jakarta Sans',sans-serif}
.cvA .ab{position:absolute}.cvA .D{font-family:'Bricolage Grotesque',sans-serif}
.cvA .chip{display:flex;align-items:center;justify-content:center;border-radius:999px;color:#fff;font-size:13px;font-weight:700;letter-spacing:.5px}
.cvA .eye{font-size:15px;font-weight:700;letter-spacing:3px}.cvA .dot{width:17px;height:17px;border-radius:50%}
.vacina-grid{grid-template-columns:repeat(5,1fr);gap:8px}.vacina-grupo{margin-bottom:12px}.vacina-grupo-titulo{margin-bottom:7px}
.vacina-card{padding:9px 11px 8px;gap:5px}.vacina-card label{font-size:9.5px}.vacina-pct{font-size:17px}.vacina-progress{height:4px}
.vacina-card.verde{background:#1EACB3}.vacina-card.laranja{background:#EA5F28}
.carta{background:linear-gradient(150deg,#1887B6 0%,#0B4D6E 100%)}.carta-lista li::before{color:#F3AC22}
.sec-num,.destaque .v,.stat-card .value,.comp-card .taxa,.vacina-pct,.carta h3,.insight-card h4,.sec h2,.subsection-title{font-family:'Baloo 2','Bricolage Grotesque',sans-serif}
/* ═══ Blocos de cor (mockups/ce-fi-elementos-2-blocos.html): KPIs chapados, cards soltos, gráficos grossos, destaque escuro ═══ */
body,.page{font-family:'Nunito','Plus Jakarta Sans',sans-serif}:root{--paper:#FAF8F3}
.lead{font-family:'Nunito',sans-serif;font-weight:600;font-size:15.5px;color:#14233C}.lead::first-letter{font:inherit;float:none;margin:0;color:inherit}
.destaque,.stat-card{border:0;border-radius:20px;color:#fff;box-shadow:none;background:var(--ac,var(--green))}
.destaque{padding:18px 22px 16px}.destaque::before{display:none}
.destaque::after,.stat-card::after{display:block;content:'';position:absolute;top:auto;left:auto;right:-18px;bottom:-22px;width:90px;height:70px;border-radius:50% 50% 0 0;background:rgba(255,255,255,.18);transform:rotate(-12deg)}
.stat-card.c-navy{background:var(--navy)}.stat-card.c-yellow{background:var(--yellow)}.stat-card.c-purple{background:var(--purple)}.stat-card.c-orange{background:var(--orange)}.stat-card.c-pink{background:var(--pink)}
.destaque .k,.destaque .c,.stat-card label,.stat-card .sub{color:rgba(255,255,255,.92);padding-left:0}
.destaque .v,.stat-card .value{color:#fff!important;font-size:44px;padding-left:0;letter-spacing:-.5px}
.comp-card{background:#fff!important;border:0;border-bottom:8px solid currentColor;border-radius:20px;box-shadow:0 10px 24px rgba(20,35,60,.09)}.comp-card::before{display:none}
.comp-card.brasil{color:#94A3B8}.comp-card.brasil .taxa{color:#64748B}.comp-card.mun{color:#DC4850}.comp-card.mun .taxa{color:#DC4850}
.comp-card .tag{display:inline-block;margin-top:10px;font-size:11px;font-weight:800;color:#fff;padding:4px 12px;border-radius:999px}
.table-wrap{border:0;border-radius:20px;box-shadow:0 10px 24px rgba(20,35,60,.09)}
table thead tr{background:#fff}table thead th{color:#5D6B7E;border-bottom:3px solid #EA5F28}table tbody td{font-weight:700}table tbody tr:nth-child(even){background:#faf6ec}table tbody td.num{color:#14233C}
.pc{display:inline-block;background:#F3AC22;color:#14233C;padding:3px 12px;border-radius:999px;font-weight:800}
.vacina-card{border-radius:20px}.vacina-progress{background:rgba(255,255,255,.3)}.vacina-progress .fill{background:#fff}
svg polyline{stroke-width:6}
.note{background:#E6F4F5;color:#14233C;border:0;border-left:4px solid #1EACB3;border-radius:12px;font-style:normal;padding:11px 18px;font-size:12px}.note strong{color:#118089}
.fontes-box{border:0;border-radius:16px;box-shadow:0 10px 24px rgba(20,35,60,.07)}
.insight-card{border-radius:20px}
/* margens laterais de 30px (antes 56px) */
.page-topbar,.page-footer,.sec,.section-body{padding-left:30px;padding-right:30px}
/* escala tipográfica do Ceará: título 28 · subtítulo 14 · texto 13–16 · rótulos e legendas >= 11,5 */
.sec h2{font-size:28px}.sec p{font-size:14px}.sec-kicker{font-size:12px}.subsection-title{font-size:15px}.lead{font-size:16px}
.destaque .k,.stat-card label{font-size:11.5px}.destaque .c,.stat-card .sub{font-size:12.5px}.stat-card .trend{font-size:11.5px}
.comp-card .local{font-size:12px}.comp-card .unidade{font-size:12px}.comp-card .tag{font-size:12px}
table thead th{font-size:11.5px}table tbody td{font-size:13.5px}table tbody td.num{font-size:15px}
.vacina-grupo-titulo{font-size:12.5px}.vacina-card label{font-size:11px}.vacina-pct{font-size:19px}.vacina-pct small{font-size:10.5px}
.fontes-box h4{font-size:11.5px}.fontes-box ul li{font-size:12.5px}.note{font-size:12.5px}.ia-note p{font-size:12.5px}
.insight-card h4{font-size:15px}.insight-card p{font-size:13px}.carta h3{font-size:24px}.carta-lista li{font-size:14.5px}
/* ajuste 2: textos de gráficos (SVG) e cartões de vacina maiores */
.page svg text{font-size:13px}.page svg text[font-weight="800"]{font-size:14px}
.vacina-card label{font-size:12px;line-height:1.25}.vacina-pct{font-size:22px}.vacina-pct small{font-size:11px}.vacina-grupo-titulo{font-size:13.5px}
.vacina-card{padding:11px 13px 10px}
/* caixa de fontes compacta: título e fonte na mesma linha */
.fontes-box{display:flex;align-items:baseline;gap:16px;padding:8px 18px;margin-top:8px;border-radius:12px}.fontes-box h4{margin:0;white-space:nowrap}.fontes-box ul{flex:1}.fontes-box ul li{padding:2px 0}
/* ritmo vertical padrão do Ceará: 16px entre todos os blocos do corpo da página; subtítulo a 10px do seu conteúdo */
.page .section-body>*{margin-top:0!important;margin-bottom:0!important}
.page .section-body>*+*{margin-top:16px!important}
.page .section-body>.subsection-title+*{margin-top:10px!important}
.destaque-grid,.stat-grid,.comparativo,.vacina-grid{gap:16px}
.destaque .v{white-space:nowrap}
.comp-card{padding:16px 14px 14px}.comp-card .tag{margin-top:6px}table tbody td{padding:8px 18px}table thead th{padding:10px 18px}
.carta{background:#DC4850;border-radius:22px;box-shadow:0 14px 30px rgba(220,72,80,.25)}.carta-accent{display:none}.carta-lista li{font-family:'Nunito',sans-serif;font-weight:600;color:#fff}.carta-lista li::before{color:#F3AC22}
</style></head><body>

<!-- CAPA -->
<div class="page"><div class="cvA" style="background:#FAF8F3">
  <div class="ab" style="left:0;top:0;width:794px;height:250px;background:linear-gradient(102deg,#009889 0%,#1EACB3 40%,#1887B6 100%)"></div>
  <div class="ab" style="left:560px;top:-130px;width:320px;height:320px;border-radius:50%;background:rgba(255,255,255,.12)"></div>
  <div class="ab" style="left:-300px;top:200px;width:1394px;height:120px;border-radius:50%;background:#FAF8F3"></div>
  <img class="ab" src="/fi/fi-logo-branca.png" style="left:56px;top:70px;height:70px">
  <div class="ab" style="left:56px;top:414px;width:36px;height:3px;background:#EA5F28"></div>
  <div class="ab eye" style="left:106px;top:402px;color:#EA5F28">RELATÓRIO DA PRIMEIRA INFÂNCIA</div>
  <div class="ab D" style="left:52px;top:424px;font-size:92px;font-weight:800;letter-spacing:-2px;color:#EA5F28">${esc(d.local)}</div>
  <div class="ab" style="left:56px;top:534px;width:560px;font-size:16px;line-height:1.5;color:#5D6B7E">Análise de nascidos vivos, mortalidade materna e infantil e cobertura vacinal da primeira infância.</div>
  <div class="ab" style="left:300px;top:660px"><img src="/fi/fi-marca.png" alt="" style="width:380px;height:auto;display:block" /></div>
  <div class="ab" style="left:56px;top:690px;width:230px;border-top:2px solid #14233C"><div style="flex:none;padding:10px 0;border-bottom:1px solid #E2E8EE;"><div style="font-size:10px;font-weight:700;letter-spacing:1.8px;color:#9AA8B4">PERÍODO DE REFERÊNCIA</div><div style="margin-top:6px;font-size:16px;font-weight:700;color:#14233C">${esc(d.mesAno)}</div></div><div style="flex:none;padding:10px 0;border-bottom:1px solid #E2E8EE;"><div style="font-size:10px;font-weight:700;letter-spacing:1.8px;color:#9AA8B4">MUNICÍPIO</div><div style="margin-top:6px;font-size:16px;font-weight:700;color:#14233C">${esc(d.local)}</div></div><div style="flex:none;padding:10px 0;"><div style="font-size:10px;font-weight:700;letter-spacing:1.8px;color:#9AA8B4">FONTES</div><div style="margin-top:6px;font-size:16px;font-weight:700;color:#14233C">SIM · SINASC · RNDS</div></div></div>
  <div class="ab D" style="left:56px;top:1030px;font-size:22px;font-weight:800;color:#1887B6">Fortaleza Inclusiva</div>
  <div class="ab chip" style="right:56px;top:1026px;width:170px;height:32px;background:#1887B6;font-size:11px">Gerado em ${esc(d.dataGeracao)}</div>
  <div class="ab" style="left:0;bottom:0;width:794px;height:9px;display:flex"><i style="flex:20;background:#1887B6"></i><i style="flex:20;background:#EA5F28"></i><i style="flex:20;background:#1EACB3"></i><i style="flex:20;background:#F3AC22"></i><i style="flex:20;background:#DC4850"></i></div>
</div></div>

<!-- PANORAMA GERAL -->
<div class="page">${topbarCe}
  ${sec('✦', C.gold, 'Síntese', 'Panorama Geral', 'Leitura integrada dos indicadores e principais pontos de atenção')}
  <div class="section-body">
    <p class="lead" data-editable>${resumo}</p>
    <div class="destaque-grid">
      <div class="destaque" style="--ac:${C.purple}"><div class="k">Nascidos vivos</div><div class="v">${fmt(d.nascTotalRecente)}</div><div class="c">registros${d.nascAnoRecente ? ` · ${d.nascAnoRecente}` : ''}</div></div>
      <div class="destaque" style="--ac:${C.green}"><div class="k">Vacinas com cobertura ≥ 80%</div><div class="v">${d.vacAcima80}</div><div class="c">de ${d.vacTotal} imunobiológicos${d.vacAno ? ` · ${d.vacAno}` : ''}</div></div>
      <div class="destaque" style="--ac:${C.yellow}"><div class="k">Mortalidade materna</div><div class="v">${dec(d.matMun)}</div><div class="c">óbitos / 100 mil NV${d.matAnoRecente ? ` · ${d.matAnoRecente}` : ''}</div></div>
      <div class="destaque" style="--ac:${C.orange}"><div class="k">Mortalidade infantil</div><div class="v">${dec(d.infMun)}</div><div class="c">óbitos / 1.000 NV${d.infAnoRecente ? ` · ${d.infAnoRecente}` : ''}</div></div>
    </div>
    <div class="fontes-box"><h4>De onde vêm estes indicadores</h4><ul>
      <li><strong>Nascidos vivos</strong> Sistema de Informações sobre Nascidos Vivos — SINASC.</li>
      <li><strong>Mortalidade materna e infantil</strong> Sistema de Informação sobre Mortalidade — SIM (DATASUS / Ministério da Saúde), com taxas calculadas sobre os nascidos vivos do período.</li>
      <li><strong>Cobertura vacinal</strong> Rede Nacional de Dados em Saúde — RNDS.</li>
    </ul></div>
    <div class="note">Síntese gerada por inteligência artificial a partir dos dados consolidados. Os números são extraídos diretamente das bases oficiais; a análise textual destaca prioridades.</div>
  </div>
  ${footerCe}
</div>

<!-- NASCIDOS VIVOS -->
<div class="page">${topbarCe}
  ${sec('1', C.purple, 'Natalidade', 'Nascidos Vivos', 'Evolução anual e distribuição por município · Fonte: SINASC')}
  <div class="section-body">
    <div class="stat-grid cols-2">
      <div class="stat-card c-purple"><label>Nascidos vivos${d.nascAnoRecente ? ` (${d.nascAnoRecente})` : ''}</label><div class="value">${fmt(d.nascTotalRecente)}</div><div class="sub">registros no período</div></div>
      <div class="stat-card"><label>Variação vs. ano anterior</label><div class="value" style="color:${d.nascVariacao >= 0 ? 'var(--green2)' : '#c12d2d'}">${d.nascVariacao >= 0 ? '+' : ''}${dec(d.nascVariacao)}%</div></div>
    </div>
    ${d.nascPorAno.length ? `<p class="subsection-title">Evolução anual de nascidos vivos (${d.nascPorAno[0].ano}–${d.nascPorAno.at(-1)!.ano})</p>${lineChartLabels(d.nascPorAno.map(r => ({ label: String(r.ano), value: r.total })), '#9d4cb3', 'Nº de nascidos vivos por ano · Fonte: SINASC', { altura: 300, ampliar: true })}` : ''}
    ${!isEst ? '' : `<p class="subsection-title">Nascidos vivos por município (${d.nascAnoRecente ?? '—'})</p>
    <div class="table-wrap"><table><thead><tr><th>Município</th><th>Nascidos vivos</th></tr></thead><tbody>${nascCidadeRows}</tbody></table></div>`}
    <div class="fontes-box"><h4>Fonte dos dados</h4><ul><li><strong>Nascidos vivos</strong> Sistema de Informações sobre Nascidos Vivos — SINASC.</li></ul></div>
    ${iaNote(n.notas?.nascidos)}
  </div>
  ${footerCe}
</div>

<!-- MORTALIDADE MATERNA -->
<div class="page">${topbarCe}
  ${sec('2', C.yellow, 'Vigilância', 'Mortalidade Materna', `Comparativo Brasil × ${d.local} · taxa por 100 mil NV`)}
  <div class="section-body">
    ${d.matAnoRecente ? `<div class="note" style="margin-bottom:14px">${iic('calendar')}Dados referentes ao ano de <strong>${d.matAnoRecente}</strong> · Fonte: SIM/DATASUS (Ministério da Saúde).</div>` : ''}
    ${compCe(d.matBrasil, isEst ? d.matMun : d.matCeara, d.matMun, 'óbitos / 100 mil NV', d.matAnoRecente)}
    <div class="stat-grid cols-2">
      <div class="stat-card c-orange"><label>Óbitos maternos${d.matAnoRecente ? ` (${d.matAnoRecente})` : ''}</label><div class="value">${fmt(d.matObitos)}</div><div class="sub">No período de referência</div></div>
      <div class="stat-card"><label>Variação</label><div class="value" style="color:${d.matTendencia === 'down' ? 'var(--green2)' : d.matTendencia === 'up' ? '#c12d2d' : 'var(--yellow)'}">${icon(d.matTendencia === 'up' ? 'trending-up' : d.matTendencia === 'down' ? 'trending-down' : 'move-right', 30, 2.4)}</div><span class="trend ${d.matTendencia === 'down' ? 'up' : d.matTendencia === 'up' ? 'down' : 'neutral'}">${esc(d.matTendLabel)}</span></div>
    </div>
    ${d.matPorAno.length ? `<p class="subsection-title">Evolução histórica da taxa de mortalidade materna (${d.matPorAno[0].ano}–${d.matPorAno.at(-1)!.ano})</p>${lineChart(d.matPorAno, '#f0a92e', 'Taxa por 100 mil nascidos vivos · Fonte: SIM/DATASUS')}` : ''}
    <div class="fontes-box"><h4>Fonte dos dados</h4><ul><li><strong>Mortalidade materna</strong> Sistema de Informação sobre Mortalidade — SIM (DATASUS / Ministério da Saúde)</li></ul></div>
    ${iaNote(n.notas?.mortMaterna)}
  </div>
  ${footerCe}
</div>

<!-- MORTALIDADE INFANTIL -->
<div class="page">${topbarCe}
  ${sec('3', C.yellow, 'Vigilância', 'Mortalidade Infantil', `Comparativo Brasil × ${d.local} · óbitos por grupo etário e causas evitáveis`)}
  <div class="section-body">
    ${d.infAnoRecente ? `<div class="note" style="margin-bottom:14px">${iic('calendar')}Dados referentes ao ano de <strong>${d.infAnoRecente}</strong> · Fonte: SIM/DATASUS (Ministério da Saúde).</div>` : ''}
    ${compCe(d.infBrasil, isEst ? d.infMun : d.infCeara, d.infMun, 'óbitos / 1.000 NV', d.infAnoRecente)}
    ${d.infPorAno.length ? `<p class="subsection-title">Evolução histórica da taxa de mortalidade infantil (${d.infPorAno[0].ano}–${d.infPorAno.at(-1)!.ano})</p>${lineChart(d.infPorAno, '#e8650a', 'Taxa por 1.000 nascidos vivos · Fonte: SIM/DATASUS')}` : ''}
    <p class="subsection-title">Óbitos por grupo etário e causas evitáveis${d.infAnoRecente ? ` (${d.infAnoRecente})` : ''}</p>
    <div class="table-wrap"><table><thead><tr><th>Grupo etário</th><th>Óbitos totais${d.infAnoRecente ? ` (${d.infAnoRecente})` : ''}</th><th>Causas evitáveis</th><th>% evitáveis</th></tr></thead><tbody>${infRows}</tbody></table></div>
    <div class="fontes-box"><h4>Fonte dos dados</h4><ul><li><strong>Mortalidade infantil</strong> Sistema de Informação sobre Mortalidade — SIM (DATASUS / Ministério da Saúde)</li></ul></div>
    ${iaNote(n.notas?.mortInfantil)}
  </div>
  ${footerCe}
</div>

<!-- COBERTURA VACINAL -->
<div class="page">${topbarCe}
  ${sec('4', C.green, 'Imunização', 'Cobertura Vacinal', `Cobertura por imunobiológico${d.vacAno ? ` · ${d.vacAno}` : ''} · Fonte: RNDS`)}
  <div class="section-body">
    <div class="note" style="margin-bottom:14px">${iic('info')}A cobertura vacinal é um índice e pode ultrapassar 100%. Cartões em verde indicam cobertura ≥ 80%.</div>
    ${vacGrupos || '<div class="note">Sem dados de cobertura vacinal para o recorte selecionado.</div>'}
    <div class="fontes-box"><h4>Fonte dos dados</h4><ul><li><strong>Cobertura vacinal</strong> Rede Nacional de Dados em Saúde — RNDS.</li></ul></div>
    ${iaNote(n.notas?.vacinal)}
  </div>
  ${footerCe}
</div>

<!-- INSIGHTS + CARTA -->
<div class="page">${topbarCe}
  ${sec('✦', C.teal, 'Análise', 'Insights e Recomendações', 'Leitura analítica gerada por inteligência artificial')}
  <div class="section-body">
    <div class="insights">${insightCards}</div>
    <div class="carta">
      <h3>Mensagem aos gestores</h3>
      <ul class="carta-lista">${cartaLis}</ul>
    </div>
  </div>
  ${footerCe}
</div>

<script>
(function () {
  window.addEventListener('message', function (ev) {
    if (!ev.data || ev.data.type !== 'ppi-edit') return;
    document.body.classList.toggle('ppi-editing', !!ev.data.on);
    document.querySelectorAll('[data-editable]').forEach(function (el) {
      el.contentEditable = ev.data.on ? 'true' : 'false';
      if (ev.data.on) el.spellcheck = false;
    });
    if (ev.data.on) {
      var first = document.querySelector('[data-editable]');
      if (first) { first.focus(); }
    }
  });
})();
</script>
</body></html>`
}
