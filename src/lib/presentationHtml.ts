/**
 * Preview HTML da apresentação (.pptx) Geral — Piauí Primeira Infância / Pacto
 * pelas Crianças. WYSIWYG do que o .pptx real vai mostrar. Espelha
 * `presentationTemplate.ts` (fonte de verdade visual e de dados: mesma
 * paleta, mesma fonte, mesmos componentes de card, mesmos ~19 tipos de
 * slide) — arquivo AUTÔNOMO por design, mesmo precedente de
 * `presentationEducacaoHtml.ts` vs `presentationEducacaoTemplate.ts`.
 *
 * Canvas fixo 1280×720px (16:9, 96dpi = LAYOUT_WIDE do pptxgenjs,
 * 13.333in×7.5in) tanto na tela quanto na impressão — o preview precisa ser
 * sempre WYSIWYG do slide, senão engana sobre o .pptx.
 *
 * Edição: mesma convenção de `presentationEducacaoHtml.ts` (data-editable,
 * data-apont, data-carta-bullet, data-carta-insight-titulo/texto, listeners
 * ppi-edit/ppi-collect) — `ReportNarrative.notas` já é um Record<string,string>
 * de chave livre, então o MESMO protocolo `apontamentos`/`carta` do postMessage
 * serve sem alteração; `mergeNarrative` (reportData.ts) já sabe ler esse formato.
 */

import type { ReportData, ReportNarrative, RecomendacaoTopico, Recomendacoes } from '@/lib/presentationTemplate'
import type { CeReportData } from '@/lib/reportTemplate'
import { PPI_MAP_GRAPH_SYMBOL } from '@/lib/ppiMapGraphSvg'
import { PAGINA_MARK, numerarPaginas } from '@/lib/reportThemePi'
import { barRowFx, BAR_FX_CSS, BAR_FX_SLIDE_CSS } from '@/lib/reportBarFx'
import { fmt, pct, esc } from './fmt'

/* ═══════════════════════════════════════════════════════════════════════════
   HELPERS
   ═══════════════════════════════════════════════════════════════════════════ */

const dec = (n: number | null | undefined) =>
  n === null || n === undefined || Number.isNaN(n) ? '—' : n.toFixed(1).replace('.', ',')
const fmtLabel = (v: string) => {
  const s = (v ?? '').replace(/_/g, ' ').toLowerCase().trim()
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : '—'
}
const norm = (s: string) => (s ?? '').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').trim()

/* polegada → px CSS a 96dpi (mesma unidade do pptxgenjs, só trocando "in" por "px") */
const IN = (n: number) => Math.round(n * 96)

/* ═══════════════════════════════════════════════════════════════════════════
   DESIGN TOKENS — mesmos hex de presentationTemplate.ts
   ═══════════════════════════════════════════════════════════════════════════ */

const NAVY = '#18406E', NAVY2 = '#142D4D', NAVY_SOFT = '#1D4A7E', NAVY_DEEP = '#0C2342'
const GREEN = '#10956D', GREEN2 = '#0B7757', GREEN_L = '#13A87B', GREEN_BG = '#E6F4EE'
const YELLOW = '#F0A92E', YELLOW_BG = '#FDF4DF', GOLD = '#CAA24A'
const PURPLE = '#9D4CB3', PINK = '#ED4DA3', ORANGE = '#E8650A', ORANGE_D = '#D85C08'
const TEAL = '#1F7A8C', BLUE = '#18406E', BLUE_BG = '#EEF3FB'
const INK = '#14233C', MUTED = '#5D6B7E', PAPER = '#FAF8F3', SURFACE = '#FFFFFF'
const LINE = '#E8E3D8', LINE2 = '#EFEBE2', RED = '#C12D2D'
const WHITE = '#FFFFFF', WHITE_90 = '#ECEFF3', WHITE_78 = '#C7D0DB', WHITE_70 = '#B3BECC', WHITE_55 = '#93A2B3'

const C_GOLD = GOLD, C_PURPLE = PURPLE, C_YELLOW = YELLOW, C_GREEN = GREEN, C_ORANGE = ORANGE, C_TEAL = TEAL, C_PINK = PINK, C_NAVY = NAVY

const FONT = "'Trebuchet MS', Tahoma, Arial, sans-serif"
const PW = IN(13.333), PH = IN(7.5), MX = IN(0.75), CW = PW - MX * 2
const BRAND_PI = 'Piauí Primeira Infância'

const fmtLocPI = (d: ReportData) => (d.escopo === 'estadual' && d.municipio === 'Piauí (Estado)' ? 'Piauí' : d.municipio)

/* logos brancas — mesmo caminho já usado em reportTemplate.ts (assets em /public) */
const PI_LOGO_HOR_BRANCA = '/Logo%20Piau%C3%AD%20Primeira%20Inf%C3%A2ncia%202/PNG/PPI_Logo_Hor_Branca.png'
const PI_ICONE_COR = '/Logo%20Piau%C3%AD%20Primeira%20Inf%C3%A2ncia%202/PNG/PPI_Icone.png'

/* ícones lucide (heart-pulse/droplet/biohazard) — mesmos paths de presentationTemplate.ts */
const LUCIDE_NODES: Record<string, string> = {
  'heart-pulse':
    '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>' +
    '<path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"/>',
  'droplet':
    '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
  'biohazard':
    '<circle cx="12" cy="11.9" r="2"/>' +
    '<path d="M6.7 3.4c-.9 2.5 0 5.2 2.2 6.7C6.5 9 3.7 9.6 2 11.6"/>' +
    '<path d="m8.9 10.1 1.4.8"/>' +
    '<path d="M17.3 3.4c.9 2.5 0 5.2-2.2 6.7 2.4-1.2 5.2-.6 6.9 1.5"/>' +
    '<path d="m15.1 10.1-1.4.8"/>' +
    '<path d="M16.7 20.8c-2.6-.4-4.6-2.6-4.7-5.3-.2 2.6-2.1 4.8-4.7 5.2"/>' +
    '<path d="M12 13.9v1.6"/>' +
    '<path d="M13.5 5.4c-1-.2-2-.2-3 0"/>' +
    '<path d="M17 16.4c.7-.7 1.2-1.6 1.5-2.5"/>' +
    '<path d="M5.5 13.9c.3.9.8 1.8 1.5 2.5"/>',
}
function lucideIcon(name: string, color: string, sw = 2) {
  const nodes = LUCIDE_NODES[name] ?? ''
  /* preserveAspectRatio explícito (por padrão os browsers aplicam
     `svg:not(:root){overflow:hidden}`, então qualquer traço que encoste na
     borda do viewBox 24×24 fica cortado sem isso — ícone "cortado", fix
     2026-09-28) */
  return `<svg viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" preserveAspectRatio="xMidYMid meet">${nodes}</svg>`
}

/* ═══════════════════════════════════════════════════════════════════════════
   CHROME — topbar, faixa 6 cores, header de seção, rodapé, fonte
   ═══════════════════════════════════════════════════════════════════════════ */

const STRIP6_CSS = `linear-gradient(to right, ${NAVY} 0%, ${NAVY} 18%, ${GREEN} 18%, ${GREEN} 38%, ${YELLOW} 38%, ${YELLOW} 54%, ${PURPLE} 54%, ${PURPLE} 70%, ${PINK} 70%, ${PINK} 85%, ${ORANGE} 85%, ${ORANGE} 100%)`

/* ícone "barras" do pill de seção (variante PI) — mesmo svg de isection-pill em reportTemplate.ts */
const SEC_PILL_ICON = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><line x1="6" y1="20" x2="6" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="18" y1="20" x2="18" y2="14"/></svg>`

/* topbar/seção/rodapé claros na variante PI — não só a capa (fix 2026-09-28,
   antes só a capa tinha o reskin, todo o resto do deck continuava escuro).
   Espelha .page-topbar/.sec/.page-footer de THEME_PI_CSS (reportThemePi.ts). */
function chrome(local: string, mesAno: string, variant: 'pactos' | 'pi' = 'pactos', brand: string = BRAND_PI) {
  if (variant === 'pi') {
    return `
    <div class="topbar topbar-pi">
      <span class="topbar-brand-pi"><img src="${PI_ICONE_COR}" alt="PPI"/>${esc(BRAND_PI.toUpperCase())}</span>
      <span class="topbar-loc-pi">${esc(`${local}${mesAno ? ` · ${mesAno}` : ''}`.toUpperCase())}</span>
    </div>
    <div class="brand-strip"></div>`
  }
  return `
    <div class="topbar">
      <span class="topbar-brand">${esc(brand.toUpperCase())}</span>
      <span class="topbar-loc">${esc(`${local}${mesAno ? ` · ${mesAno}` : ''}`.toUpperCase())}</span>
    </div>
    <div class="brand-strip"></div>`
}

function footer(variant: 'pactos' | 'pi' = 'pactos', brand: string = BRAND_PI, rotulo: string = 'Pacto pelas Crianças') {
  if (variant === 'pi') {
    return `
    <div class="footer footer-pi">
      <span class="footer-brand-pi">${esc(BRAND_PI)}</span>
      <span class="footer-right-pi"><span class="progress-row">${PAGINA_MARK}</span><span class="footer-url-pi">primeirainfancia.pi.gov.br</span></span>
    </div>
    <div class="footer-strip"></div>`
  }
  return `
    <div class="footer">
      <span class="footer-brand">${esc(brand)}</span>
      <span class="footer-label">${esc(rotulo)}</span>
    </div>
    <div class="footer-strip"></div>`
}

/* Numeração das seções da apresentação Geral: SEQUENCIAL, na ordem em que os slides são montados, e um número por
   seção (slides da mesma seção — ex.: os 5 de Mortalidade Materna — repartem o número). Antes era fixo por tópico
   ('✦' no Panorama/Implantação/Orientações/Carta e 1–7 no resto, fora de ordem e com saltos ao filtrar tópicos), e o "01"
   caía na 2ª seção. A montagem é síncrona, então o contador de módulo é seguro; é zerado no início de cada build. */
let secOrdem = new Map<string, number>()
function secNum(grupo: string): string {
  if (!secOrdem.has(grupo)) secOrdem.set(grupo, secOrdem.size + 1)
  return String(secOrdem.get(grupo))
}

/** Variante PI (capa clara): ✦ fantasma no extremo direito de TODA barra de seção (espelha o número fantasma da esquerda). */
function sec(num: string, accent: string, kicker: string, title: string, sub: string, variant: 'pactos' | 'pi' = 'pactos') {
  if (variant === 'pi') {
    const ghost = /^\d+$/.test(num) ? num.padStart(2, '0') : num
    return `
    <div class="sec sec-pi" style="--sec-ac:${accent}">
      <div class="sec-ghost-pi">${esc(ghost)}</div>
      <div class="sec-pill-pi">${SEC_PILL_ICON}</div>
      <div class="sec-text">
        <div class="sec-title-pi">${esc(title)}</div>
        <div class="sec-sub-pi">${esc(sub)}</div>
      </div>
      <div class="sec-star-pi">✦</div>
    </div>`
  }
  return `
    <div class="sec" style="background:linear-gradient(90deg, ${NAVY} 0%, ${NAVY2} 100%)">
      <div class="sec-glow" style="background:${accent}"></div>
      <div class="sec-num" style="border-color:${accent}; color:${accent}">${esc(num)}</div>
      <div class="sec-text">
        <div class="sec-kicker" style="color:${accent}">${esc(kicker.toUpperCase())}</div>
        <div class="sec-title">${esc(title)}</div>
        <div class="sec-sub">${esc(sub)}</div>
      </div>
    </div>`
}

/* box de fonte padrão — mesmo em todos os slides PI (addImplFonte/"Fonte dos dados") */
function fonteBox(texto: string, accent: string) {
  return `
    <div class="fonte-box" style="border-left-color:${accent}">
      <div class="fonte-label">Fonte dos dados</div>
      <div class="fonte-texto">${esc(texto)}</div>
    </div>`
}

/* legenda de fonte compacta, 1 linha, com barra de acento — usada onde a
   fonte fica logo abaixo de um card (não no rodapé do slide, ver fonteBox
   pra essa outra variante). Antes era texto solto, fora de qualquer card
   (fix 2026-09-28, pedido do usuário). */
function fonteMini(texto: string, accent: string) {
  return `<div class="fonte-mini" style="border-left-color:${accent}">${esc(texto)}</div>`
}

/* posicionamento absoluto — mesmo sistema x/y/w/h em polegadas convertido pra px */
function pos(xIn: number, yIn: number, wIn: number, hIn: number, inner: string) {
  return `<div class="abs" style="left:${IN(xIn)}px; top:${IN(yIn)}px; width:${IN(wIn)}px; height:${IN(hIn)}px">${inner}</div>`
}

/* ═══════════════════════════════════════════════════════════════════════════
   COMPONENTES — espelham addDestaque/addStatCard/addCompCard/addTabela/
   addEvolutionChartCard/addMultiLineChartCard/addVacinaCard/addInsightCard/
   addCarta de presentationTemplate.ts
   ═══════════════════════════════════════════════════════════════════════════ */

function destaqueCard(label: string, value: string, caption: string, accent: string) {
  return `
    <div class="destaque-card" style="--ac:${accent}">
      <div class="destaque-dot"></div>
      <div class="destaque-k">${esc(label)}</div>
      <div class="destaque-v">${esc(value)}</div>
      <div class="destaque-under"></div>
      <div class="destaque-c">${esc(caption)}</div>
    </div>`
}

function statCard(label: string, value: string, caption: string, accent: string) {
  return `
    <div class="stat-card" style="--ac:${accent}">
      <div class="stat-bar"></div>
      <div class="stat-label">${esc(label)}</div>
      <div class="stat-value">${esc(value)}</div>
      <div class="stat-under"></div>
      <div class="stat-sub">${esc(caption)}</div>
    </div>`
}

const COMP_CFG: Record<string, { bg: string; bd: string; tx: string }> = {
  brasil:    { bg: BLUE_BG,  bd: '#CDD9F0', tx: NAVY },
  piaui:     { bg: GREEN_BG, bd: '#AEDDCD', tx: GREEN2 },
  municipio: { bg: YELLOW_BG, bd: '#F1D695', tx: '#9A6A00' },
}
function compCard(label: string, value: string, unit: string, variant: 'brasil' | 'piaui' | 'municipio', tag?: { texto: string; cor: string }) {
  const c = COMP_CFG[variant]
  return `
    <div class="comp-card comp-${variant}" style="background:${c.bg}; border-color:${c.bd}; color:${c.tx}">
      <div class="comp-tick" style="background:${c.tx}"></div>
      <div class="comp-local">${esc(label.toUpperCase())}</div>
      <div class="comp-taxa">${esc(value)}</div>
      <div class="comp-under" style="background:${c.tx}"></div>
      <div class="comp-unidade">${esc(unit)}</div>
      ${tag ? `<div class="comp-tag" style="background:${tag.cor}">${esc(tag.texto)}</div>` : ''}
    </div>`
}

function tabelaHtml(headers: string[], rows: string[][], colWPct: number[], accent: string) {
  const thead = headers.map((h, i) => `<th style="width:${colWPct[i]}%; text-align:${i === 0 ? 'left' : 'center'}">${esc(h.toUpperCase())}</th>`).join('')
  const tbody = rows.map((r, ri) => `<tr style="background:${ri % 2 === 0 ? SURFACE : '#F6F3EC'}">${
    r.map((c, ci) => `<td style="text-align:${ci === 0 ? 'left' : 'center'}; font-weight:${ci > 0 ? 700 : 400}; color:${ci > 0 ? NAVY : INK}">${esc(c)}</td>`).join('')
  }</tr>`).join('')
  return `<table class="pi-table" style="border-top-color:${accent}"><thead><tr>${thead}</tr></thead><tbody>${tbody}</tbody></table>`
}

/* lista de barras horizontais simples (rótulo · barra · valor) — mesmo padrão
   visual de "crianças por faixa etária" (addSlideCriancasPI) e addImplBars,
   desenhada direto em HTML (sem SVG), como .progress-track do arquivo molde */
function barsList(items: { label: string; value: number; color: string }[], _fmtVal: (n: number) => string = fmt, totalOverride?: number) {
  const total = totalOverride ?? (items.reduce((s, it) => s + it.value, 0) || 1)
  const max = Math.max(...items.map(it => it.value), 1)
  const rows = items.map(it => barRowFx({ label: it.label, value: it.value, pct: it.value / total * 100, width: Math.max((it.value / max) * 100, 3), color: it.color })  ).join('')
  return `<div class="barlist">${rows}</div>`
}

/* gráfico de evolução (série única, barras) — espelha addEvolutionChartCard:
   trilho de fundo full-height, barra com tom mais forte no ano mais recente */
const CHART_W_DEFAULT = 640, CHART_H_DEFAULT = 260
const CARD_PAD_X = 14, CARD_PAD_Y = 10, CARD_HEADER_H = 26
function chartBox(wIn: number, hIn: number) {
  return { w: Math.max(IN(wIn) - CARD_PAD_X * 2, 10), h: Math.max(IN(hIn) - CARD_PAD_Y * 2 - CARD_HEADER_H, 10) }
}
function cardWrap(title: string, accent: string, inner: string) {
  return `
    <div class="chart-card">
      <div class="chart-title">${esc(title)}</div>
      <div class="chart-underline" style="background:${accent}"></div>
      <div class="chart-body">${inner}</div>
    </div>`
}


/* gráfico de linhas (multi-série) — espelha addMultiLineChartCard: grade
   horizontal, legenda no canto superior direito, ponto+rótulo por ano */
function lineChartCardHtml(title: string, labels: string[], series: { name: string; color: string; values: number[] }[], fmtVal: (n: number) => string = fmt, box?: { w: number; h: number }) {
  const W = box?.w ?? CHART_W_DEFAULT, H = box?.h ?? CHART_H_DEFAULT
  const padL = 28, padR = 28, padTop = 40, padBot = 30
  const plotX = padL, plotW = W - padL - padR
  const plotTop = padTop, plotBot = H - padBot, plotH = plotBot - plotTop
  const n = labels.length || 1
  const vmax = Math.max(...series.flatMap(s => s.values), 1)
  let grid = ''
  for (let g = 0; g <= 3; g++) {
    const gy = plotTop + (plotH / 3) * g
    grid += `<line x1="${plotX}" y1="${gy}" x2="${plotX + plotW}" y2="${gy}" stroke="${g === 3 ? LINE : LINE2}" stroke-width="1"/>`
  }
  const px = (i: number) => (n > 1 ? plotX + (plotW / (n - 1)) * i : plotX + plotW / 2)
  const py = (v: number) => plotBot - (v / vmax) * plotH
  let lines = ''
  series.forEach(se => {
    const points = se.values.map((v, i) => `${px(i)},${py(v)}`).join(' ')
    lines += `<polyline points="${points}" fill="none" stroke="${se.color}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`
  })
  series.forEach((se, si) => {
    se.values.forEach((v, i) => {
      const cx = px(i), cy = py(v)
      lines += `<circle cx="${cx}" cy="${cy}" r="4" fill="${SURFACE}" stroke="${se.color}" stroke-width="2"/>`
      lines += `<text x="${cx}" y="${si === 0 ? cy - 12 : cy + 20}" text-anchor="middle" font-size="10" font-weight="700" fill="${se.color}">${esc(fmtVal(v))}</text>`
    })
  })
  labels.forEach((lb, i) => {
    lines += `<text x="${px(i)}" y="${plotBot + 20}" text-anchor="middle" font-size="11" fill="${MUTED}">${esc(lb)}</text>`
  })
  const legend = series.length > 1 ? series.map(se =>
    `<span class="legend-item"><span class="legend-dot" style="background:${se.color}"></span>${esc(se.name)}</span>`).join('') : ''
  return cardWrap(title, series[0]?.color ?? INK, `${legend ? `<div class="chart-legend">${legend}</div>` : ''}<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${grid}${lines}</svg>`)
}

/* vacina-card — corresponde a addVacinaCard: verde se >=80%, laranja se <80% */
/* hPx — altura do card em px; permite encolher quando o slide de Vacinas
   precisa de linhas mais baixas pra caber todos os grupos (ver slideVacinas).
   k escala padding/fonte proporcionalmente, mesmo esquema do addVacinaCard
   em presentationTemplate.ts (hPx=82 ⇒ k=1, layout idêntico ao original). */
function vacinaCardHtml(label: string, pctVal: number | null, ano: number | string, hPx: number = 82) {
  const ok = (pctVal ?? 0) >= 80
  const bg = ok ? GREEN : ORANGE, deep = ok ? GREEN2 : ORANGE_D
  const k = hPx / 82
  return `
    <div class="vacina-card" style="background:${bg}; height:${hPx}px; padding:${Math.round(8 * k)}px ${Math.round(16 * k)}px">
      <div class="vacina-foot" style="background:${deep}; height:${Math.round(22 * k)}px"></div>
      <div class="vacina-dot" style="width:${Math.round(12 * k)}px; height:${Math.round(12 * k)}px; top:${Math.round(12 * k)}px; right:${Math.round(12 * k)}px"></div>
      <div class="vacina-label" style="font-size:${Math.max(7, 9 * k).toFixed(1)}px">${esc(label)}</div>
      <div class="vacina-pct" style="font-size:${Math.max(13, 19 * k).toFixed(1)}px; margin-top:${Math.round(6 * k)}px">${pctVal === null ? '—' : esc(pct(pctVal))}</div>
      <div class="vacina-ano" style="font-size:${Math.max(6.5, 8 * k).toFixed(1)}px; margin-top:${Math.round(2 * k)}px">${esc(String(ano))}</div>
    </div>`
}

/* insight-card em largura total (empilhado) — corresponde ao uso de
   addInsightCard na SLIDE INSIGHTS (diferente do insight-row 3-colunas da
   Carta em presentationEducacaoHtml.ts) */
function insightCardFull(idx: number, titulo: string, texto: string) {
  return `
    <div class="insight-full">
      <div class="insight-full-glow"></div>
      <div class="insight-full-badge">${idx}</div>
      <div class="insight-full-body">
        <div class="insight-full-titulo" data-carta-insight-titulo data-editable>${esc(titulo)}</div>
        <div class="insight-full-under"></div>
        <div class="insight-full-texto" data-carta-insight-texto data-editable>${esc(texto)}</div>
      </div>
    </div>`
}

/* carta — barra esquerda segmentada verde→amarelo→laranja (addCarta),
   assinatura DENTRO do card (fix 2026-09-28: ficava solta abaixo dele, fora
   do "Mensagem aos gestores" — o usuário achou que devia estar dentro) */
function cartaBoxSeg(bullets: string[], variant: 'pactos' | 'pi' = 'pactos', assin?: { sigla: string; nome: string; cargo: string }) {
  const bs = bullets.length ? bullets.slice(0, 4) : ['Os indicadores consolidados subsidiam o planejamento das ações de primeira infância.']
  const bulletsHtml = bs.map(b => `<div class="carta-bullet" data-carta-bullet data-editable>→&nbsp;&nbsp;&nbsp;${esc(b)}</div>`).join('')
  return `
    <div class="carta-box-seg">
      <div class="carta-seg-bar">
        <span style="background:${GREEN}"></span><span style="background:${YELLOW}"></span><span style="background:${ORANGE}"></span>
      </div>
      <div class="carta-box-title">Mensagem aos gestores</div>
      <div class="carta-box-under"></div>
      <div class="carta-bullets">${bulletsHtml}</div>
      <div class="carta-sig">
        <div class="carta-sig-av">${assin ? esc(assin.sigla) : variant === 'pi' ? 'PI' : 'IF'}</div>
        <div>
          <div class="carta-sig-name">${assin ? esc(assin.nome) : variant === 'pi' ? 'Piauí Primeira Infância' : 'Isabel Fonteles'}</div>
          <div class="carta-sig-role">${assin ? esc(assin.cargo) : variant === 'pi' ? 'Coordenação de Primeira Infância · Governo do Estado do Piauí' : 'Primeira-Dama do Estado do Piauí · Coordenadora do Pacto pelas Crianças'}</div>
        </div>
      </div>
    </div>`
}

/* capa clara (variante PI) — usada por qualquer capa que passe variant='pi',
   parametrizada igual a capaHtml() de reportTemplate.ts (mesmo padrão). */
function slideCapaClaraPI(o: {
  selo: string; eyebrow: string; pre: string; nome: string; lead: string
  meta: { label: string; value: string }[]; dataGeracao: string
}) {
  return `
  <section class="slide">
    <div class="pcapa">
      <div class="pcapa-glow pcapa-glow-1"></div><div class="pcapa-glow pcapa-glow-2"></div><div class="pcapa-glow pcapa-glow-3"></div>
      <div class="pcapa-watermark"><svg viewBox="0 0 660 800" xmlns="http://www.w3.org/2000/svg"><use href="#ppi-map-graph"></use></svg></div>
      <div class="pcapa-top">
        <div class="pcapa-id">
          <img src="${PI_ICONE_COR}" alt="PPI" /><div class="div"></div>
          <div><strong>PIAUÍ PRIMEIRA INFÂNCIA</strong><span>Governo do Estado do Piauí</span></div>
        </div>
        <div class="pcapa-seal"><b>Governo do Estado do Piauí</b><span>${esc(o.selo)}</span></div>
      </div>
      <div class="pcapa-eyebrow"><span class="pcapa-eyebrow-tick"></span><span>${esc(o.eyebrow.toUpperCase())}</span></div>
      <div class="pcapa-h2">${esc(o.pre)}</div>
      <div class="pcapa-h1">${esc(o.nome)}</div>
      <div class="pcapa-lead">${esc(o.lead)}</div>
      <div class="pcapa-icon-hero"><img src="${PI_ICONE_COR}" alt="PPI" /></div>
      <div class="pcapa-meta">${o.meta.map(m => `<div class="pcapa-meta-item"><div class="pcapa-meta-label">${esc(m.label.toUpperCase())}</div><div class="pcapa-meta-value">${esc(m.value)}</div></div>`).join('')}</div>
      <div class="pcapa-bottom">
        <div class="pcapa-brand">Piauí Primeira Infância</div>
        <span class="pcapa-chip"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>Gerado em ${esc(o.dataGeracao)}</span>
      </div>
      <div class="pcapa-strip" style="background:${STRIP6_CSS}"></div>
    </div>
  </section>`
}

/* ═══════════════════════════════════════════════════════════════════════════
   SLIDE 1 · CAPA
   ═══════════════════════════════════════════════════════════════════════════ */
function slideCapa(d: ReportData, variant: 'pactos' | 'pi' = 'pactos') {
  const isEst = d.escopo === 'estadual'
  if (variant === 'pi') return slideCapaClaraPI({
    selo: `Primeira Infância · ${isEst ? 'Estadual' : 'Municipal'}`,
    eyebrow: `Relatório ${isEst ? 'Estadual' : 'Municipal'}`,
    pre: isEst ? 'Relatório Integrado do' : 'Município de',
    nome: isEst ? 'Estado do Piauí' : d.municipio,
    lead: 'Panorama da primeira infância: crianças e gestantes cadastradas no PPI, mortalidade materna e infantil e cobertura vacinal.',
    meta: [
      { label: 'Período de Referência', value: d.mesAno },
      { label: isEst ? 'Abrangência' : 'Município', value: isEst ? 'Estado do Piauí' : d.municipio },
      { label: 'Fontes', value: 'PPI · SIM · RNDS' },
    ],
    dataGeracao: d.dataGeracao,
  })
  return `
  <section class="slide slide-capa" style="background:linear-gradient(135deg, ${NAVY_SOFT} 0%, ${NAVY} 42%, ${NAVY_DEEP} 100%)">
    <div class="capa-glow"></div>
    <div class="capa-ring capa-ring-1"></div>
    <div class="capa-ring capa-ring-2"></div>
    <div class="capa-top">
      <img class="capa-logo" src="${PI_LOGO_HOR_BRANCA}" alt="${esc(BRAND_PI)}" />
      <div class="capa-seal">
        <div class="capa-seal-top">PACTO PELAS CRIANÇAS</div>
        <div class="capa-seal-sub">Governo do Estado do Piauí</div>
      </div>
    </div>

    <div class="capa-eyebrow"><span class="capa-eyebrow-tick"></span>RELATÓRIO ${(isEst ? 'ESTADUAL' : 'MUNICIPAL')}</div>
    <div class="capa-h2">${isEst ? 'Relatório Integrado do' : 'Município de'}</div>
    <div class="capa-h1">${esc(isEst ? 'Estado do Piauí' : d.municipio)}</div>
    <div class="capa-lead">Panorama da primeira infância: crianças e gestantes cadastradas no PPI, mortalidade materna e infantil e cobertura vacinal.</div>

    <div class="capa-meta">
      <div class="capa-meta-item"><div class="capa-meta-label">PERÍODO DE REFERÊNCIA</div><div class="capa-meta-value">${esc(d.mesAno)}</div></div>
      <div class="capa-meta-item"><div class="capa-meta-label">${esc(isEst ? 'ABRANGÊNCIA' : 'MUNICÍPIO')}</div><div class="capa-meta-value">${esc(isEst ? 'Estado do Piauí' : d.municipio)}</div></div>
      <div class="capa-meta-item"><div class="capa-meta-label">FONTES</div><div class="capa-meta-value">PPI · SIM · RNDS</div></div>
    </div>

    <div class="capa-bottom">
      <div class="capa-brand">${esc(BRAND_PI)}</div>
      <div class="capa-chip">Gerado em ${esc(d.dataGeracao)}</div>
    </div>
    <div class="capa-strip" style="background:${STRIP6_CSS}"></div>
  </section>`
}

/* ═══════════════════════════════════════════════════════════════════════════
   SLIDE 2 · PANORAMA GERAL
   ═══════════════════════════════════════════════════════════════════════════ */
function slidePanorama(d: ReportData, n: ReportNarrative, variant: 'pactos' | 'pi' = 'pactos') {
  const leadFull = n.resumoExecutivo || `Este relatório consolida indicadores da primeira infância ${d.escopo === 'estadual' ? 'do estado do Piauí' : `do município de ${d.municipio}`} a partir da plataforma PPI, mortalidade SIM/DATASUS e cobertura vacinal RNDS.`
  const lead = leadFull.length > 620 ? leadFull.slice(0, 617).replace(/\s+\S*$/, '') + '…' : leadFull
  const fontes = [
    ['Crianças e gestantes', 'Plataforma PPI — Piauí Primeira Infância (cadastros das equipes municipais).'],
    ['Mortalidade materna e infantil', 'Sistema de Informação sobre Mortalidade — SIM (DATASUS / Ministério da Saúde).'],
    ['Cobertura vacinal', 'Rede Nacional de Dados em Saúde — RNDS / SI-PNI.'],
  ]
  const fontesHtml = fontes.map(([f, dc], i) => `
    <div class="fontes-row" style="background:${i % 2 === 0 ? SURFACE : '#F0F5F8'}">
      <div class="fontes-nome">${esc(f)}</div><div class="fontes-desc">${esc(dc)}</div>
    </div>`).join('')
  return `
  <section class="slide" style="background:${PAPER}">
    ${chrome(fmtLocPI(d), d.mesAno, variant)}
    ${sec(secNum('panorama'), C_GOLD, 'Síntese', 'Panorama Geral', 'Leitura integrada dos indicadores e principais pontos de atenção', variant)}
    <div class="abs" style="left:${MX}px; top:${IN(1.45)}px; width:${CW}px; height:${IN(1.3)}px; font-size:11px; color:${INK}; line-height:1.5" data-editable data-apont="resumoExecutivo">${esc(lead)}</div>
    <div class="abs panorama-cards" style="left:${MX}px; top:${IN(2.92)}px; width:${CW}px">
      ${destaqueCard('Crianças de 0 a 6 anos', fmt(d.criancasTotal), 'cadastradas no PPI', C_PURPLE)}
      ${destaqueCard('Gestantes ativas', fmt(d.gestTotal), `${fmt(d.gestAltoRisco)} em alto risco`, C_PINK)}
      ${destaqueCard('Mortalidade materna', dec(d.matMun), `óbitos / 100 mil NV${d.matAnoRecente ? ` · ${d.matAnoRecente}` : ''}`, C_YELLOW)}
      ${destaqueCard('Mortalidade infantil', dec(d.infMun), `óbitos / 1.000 NV${d.infAnoRecente ? ` · ${d.infAnoRecente}` : ''}`, ORANGE)}
    </div>
    <div class="abs" style="left:${MX}px; top:${IN(4.55)}px; width:${CW}px; font-size:9px; font-weight:700; color:${MUTED}; letter-spacing:.4px">DE ONDE VÊM ESTES INDICADORES</div>
    <div class="abs" style="left:${MX}px; top:${IN(4.83)}px; width:${CW}px">${fontesHtml}</div>
    <div class="abs" style="left:${MX}px; top:${IN(6.05)}px; width:${CW}px; font-size:8px; font-style:italic; color:${MUTED}">Síntese gerada por inteligência artificial a partir dos dados consolidados. Os números são extraídos diretamente das bases; a análise textual destaca prioridades.</div>
    ${footer(variant)}
  </section>`
}

/* ═══════════════════════════════════════════════════════════════════════════
   SLIDE 3 · CRIANÇAS CADASTRADAS
   ═══════════════════════════════════════════════════════════════════════════ */
function slideCriancas(d: ReportData, n: ReportNarrative, variant: 'pactos' | 'pi' = 'pactos') {
  const faixas = [{ label: '0 a 3 anos', value: d.faixa.f03 }, { label: '4 a 5 anos', value: d.faixa.f45 }, { label: '6 anos', value: d.faixa.f6 }]
  return `
  <section class="slide" style="background:${PAPER}">
    ${chrome(fmtLocPI(d), d.mesAno, variant)}
    ${sec(secNum('criancas'), C_PURPLE, 'Cadastros', 'Crianças Cadastradas no PPI', 'Por faixa etária, zona de residência e cor/raça', variant)}
    ${pos(0.75, 1.5, 5.7, 1.86, cardWrap('Crianças por faixa etária', C_PURPLE, barsList(faixas.map(f => ({ ...f, color: C_PURPLE })), fmt)))}
    <div class="abs" style="left:${MX}px; top:${IN(3.5)}px; width:${IN(5.7)}px; font-size:11px; font-weight:700; color:${INK}">Crianças por zona</div>
    ${pos(0.75, 3.86, 2.75, 1.18, statCard('Zona urbana', fmt(d.zona.urbana), pct(d.zona.pctUrbana), BLUE))}
    ${pos(0.75 + 2.85, 3.86, 2.75, 1.18, statCard('Zona rural', fmt(d.zona.rural), pct(d.zona.pctRural), ORANGE))}
    ${d.cor.length ? `
    <div class="abs" style="left:${IN(6.9)}px; top:${IN(1.5)}px; width:${CW - IN(6.15)}px; font-size:11px; font-weight:700; color:${INK}">Crianças por cor / raça</div>
    ${pos(6.9, 1.86, PW / 96 - 6.9 - 0.75, 2.4, tabelaHtml(['Cor / Raça', 'Total', '%'], d.cor.map(c => [c.label, fmt(c.total), pct(c.pct)]), [46, 30, 24], C_PURPLE))}` : ''}
    ${n.notas?.criancas ? `<div class="abs apont-inline" style="left:${IN(6.9)}px; top:${IN(4.4)}px; width:${CW - IN(6.15)}px" data-editable data-apont="criancas">Apontamento: ${esc(n.notas.criancas)}</div>` : ''}
    ${pos(0.75, 6.1, CW / 96, 0.6, fonteBox('Crianças cadastradas — Plataforma PPI (Piauí Primeira Infância).', C_PURPLE))}
    ${footer(variant)}
  </section>`
}

/* ═══════════════════════════════════════════════════════════════════════════
   SLIDE 4 · GESTANTES
   ═══════════════════════════════════════════════════════════════════════════ */
function slideGestantes(d: ReportData, n: ReportNarrative, variant: 'pactos' | 'pi' = 'pactos') {
  const sw = (CW / 96 - 0.8) / 3
  return `
  <section class="slide" style="background:${PAPER}">
    ${chrome(fmtLocPI(d), d.mesAno, variant)}
    ${sec(secNum('gestantes'), C_PINK, 'Pré-natal', 'Gestantes Cadastradas na Plataforma', 'Dados gerais, adolescentes, alto risco e meses prováveis de parto', variant)}
    ${pos(0.75, 1.5, sw, 1.18, statCard('Gestantes ativas', fmt(d.gestTotal), 'em concepção', C_PINK))}
    ${pos(0.75 + sw + 0.4, 1.5, sw, 1.18, statCard('Gestantes adolescentes', fmt(d.gestAdolescentes), `${pct(d.gestPctAdolescentes)} · até 19 anos`, YELLOW))}
    ${pos(0.75 + (sw + 0.4) * 2, 1.5, sw, 1.18, statCard('Em alto risco', fmt(d.gestAltoRisco), 'estratificação gestacional', RED))}
    ${d.mesesParto.length ? `
    <div class="abs" style="left:${MX}px; top:${IN(3.0)}px; width:${CW}px; font-size:11px; font-weight:700; color:${INK}">Meses prováveis de parto (próximos picos)</div>
    ${pos(0.75, 3.36, CW / 96, 1.5, tabelaHtml(['Mês', 'Gestantes', '% do total', 'Relevância'], d.mesesParto.map(m => [m.mes, fmt(m.n), pct(m.pct), m.relevancia]), [28, 20, 20, 32], C_PINK))}` : ''}
    <div class="abs alerta-box" style="left:${MX}px; top:${IN(5.0)}px; width:${CW}px; height:${IN(1.0)}px">
      <div class="alerta-title">Gestantes de alto risco · Piauí Saúde Digital</div>
      <div class="alerta-texto">As gestantes de alto risco devem ter acompanhamento conjunto com o Piauí Saúde Digital (telemedicina para hospitais estaduais). Mantenha o cadastro atualizado no PPI para melhor rastreabilidade.</div>
    </div>
    ${n.notas?.gestantes ? `<div class="abs apont-inline muted" style="left:${MX}px; top:${IN(6.15)}px; width:${CW}px" data-editable data-apont="gestantes">${esc(n.notas.gestantes)}</div>` : ''}
    ${footer(variant)}
  </section>`
}

/* ═══════════════════════════════════════════════════════════════════════════
   SLIDE 5 · MORTALIDADE MATERNA
   ═══════════════════════════════════════════════════════════════════════════ */
function slideMaterna(d: ReportData, variant: 'pactos' | 'pi' = 'pactos') {
  const isEst = d.escopo === 'estadual'
  const comps: { l: string; v: number | null; e: 'brasil' | 'piaui' | 'municipio' }[] = isEst
    ? [{ l: 'Brasil', v: d.matBrasil, e: 'brasil' }, { l: 'Piauí', v: d.matMun, e: 'piaui' }]
    : [{ l: 'Brasil', v: d.matBrasil, e: 'brasil' }, { l: 'Piauí', v: d.matPiaui, e: 'piaui' }, { l: d.municipio, v: d.matMun, e: 'municipio' }]
  const cw = isEst ? 4.5 : 3.3
  const temLinha2 = d.matPorCausaPorAno.length > 0
  /* os dois gráficos cobrem o MESMO intervalo de anos — largura sempre igual
     (50/50), nunca 56/44 (fix 2026-09-28) */
  const lowW = temLinha2 ? (CW / 96 - 0.3) / 2 : CW / 96
  const chartY = 5.23, chartH = 1.75
  return `
  <section class="slide" style="background:${PAPER}">
    ${chrome(fmtLocPI(d), d.mesAno, variant)}
    ${sec(secNum('materna'), C_YELLOW, 'Vigilância', 'Mortalidade Materna', `Comparativo Brasil × Piauí${isEst ? '' : ` × ${d.municipio}`} · taxa por 100 mil NV`, variant)}
    <div class="abs comp-row" style="left:${MX}px; top:${IN(1.47)}px; width:${CW}px; height:${IN(2.0)}px">
      ${comps.map(c => `<div style="width:${IN(cw)}px">${compCard(c.l, dec(c.v), 'óbitos / 100 mil NV', c.e)}</div>`).join('')}
    </div>
    ${d.matAnoRecente ? pos(0.75, 3.55, CW / 96, 0.3, fonteMini(`Dados referentes ao ano de ${d.matAnoRecente} · Fonte: SIM/DATASUS (Ministério da Saúde).`, C_YELLOW)) : ''}
    ${pos((PW / 96 - 9.5) / 2, 3.93, 4.5, 1.18, statCard(`Óbitos maternos${d.matAnoRecente ? ` (${d.matAnoRecente})` : ''}`, fmt(d.matObitos), 'no período de referência', ORANGE))}
    ${pos((PW / 96 - 9.5) / 2 + 5.0, 3.93, 4.5, 1.18, statCard('Variação', d.matTendLabel, '', d.matTendencia === 'down' ? GREEN : d.matTendencia === 'up' ? RED : YELLOW))}
    ${d.matPorAno.length ? pos(0.75, chartY, lowW, chartH, lineChartCardHtml(
      `Evolução histórica da taxa de mortalidade materna (${d.matPorAno[0].ano}–${d.matPorAno.at(-1)!.ano})`,
      d.matPorAno.map(r => String(r.ano)), [{ name: 'Taxa', color: C_YELLOW, values: d.matPorAno.map(r => r.taxa) }], dec, chartBox(lowW, chartH))) : ''}
    ${temLinha2 ? pos(0.75 + lowW + 0.3, chartY, CW / 96 - lowW - 0.3, chartH, lineChartCardHtml(
      `Causas diretas × indiretas por ano (${d.matPorCausaPorAno[0].ano}–${d.matPorCausaPorAno.at(-1)!.ano})`,
      d.matPorCausaPorAno.map(r => String(r.ano)),
      [{ name: 'Diretas', color: C_ORANGE, values: d.matPorCausaPorAno.map(r => r.diretas) }, { name: 'Indiretas', color: C_GREEN, values: d.matPorCausaPorAno.map(r => r.indiretas) }],
      fmt, chartBox(CW / 96 - lowW - 0.3, chartH))) : ''}
    ${footer(variant)}
  </section>`
}

/* ═══════════════════════════════════════════════════════════════════════════
   SLIDE 5b · MORTALIDADE MATERNA POR CAUSA
   ═══════════════════════════════════════════════════════════════════════════ */
function slideCausasMaternas(d: ReportData, variant: 'pactos' | 'pi' = 'pactos'): string | null {
  const c = d.matPorCausa
  if (!c || c.total <= 0) return null
  const isEst = d.escopo === 'estadual'
  const linhas = [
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
  if (!linhas.length) return null
  return `
  <section class="slide" style="background:${PAPER}">
    ${chrome(fmtLocPI(d), d.mesAno, variant)}
    ${sec(secNum('materna'), C_YELLOW, 'Vigilância', 'Mortalidade Materna por Causa', `Detalhamento dos óbitos maternos declarados por causa obstétrica${isEst ? '' : ` · ${d.municipio}`}`, variant)}
    ${d.matAnoRecente ? `<div class="abs fonte-nota" style="left:${IN(0.85)}px; top:${IN(1.4)}px; width:${CW - IN(0.2)}px">Dados referentes ao ano de ${d.matAnoRecente} · Fonte: SIM/DATASUS (Ministério da Saúde).</div>` : ''}
    <div class="abs" style="left:${MX}px; top:${IN(1.85)}px; width:${CW}px; font-size:11px; font-weight:700; color:${INK}">Óbitos maternos por causa (2026)</div>
    ${d.matPorCausaPorAno.length ? pos(0.75, 2.25, CW / 96, 4.35, lineChartCardHtml(
      `Evolução por ano · causas obstétricas diretas × indiretas (${d.matPorCausaPorAno[0].ano}–${d.matPorCausaPorAno.at(-1)!.ano})`,
      d.matPorCausaPorAno.map(r => String(r.ano)),
      [{ name: 'Diretas', color: C_ORANGE, values: d.matPorCausaPorAno.map(r => r.diretas) }, { name: 'Indiretas', color: C_GREEN, values: d.matPorCausaPorAno.map(r => r.indiretas) }],
      fmt, chartBox(CW / 96, 4.35)))
      : pos(0.75, 2.2, CW / 96, 3.0, tabelaHtml(['Causa', 'Óbitos', '% do total de maternos'],
          [...linhas.map(r => [(r.sub ? '　' : '') + r.label, fmt(r.n), pct(c.total > 0 ? (r.n / c.total) * 100 : 0)]),
           ['Total de óbitos maternos declarados', fmt(c.total), '100%']], [50, 20, 30], C_YELLOW))}
    ${footer(variant)}
  </section>`
}

/* ═══════════════════════════════════════════════════════════════════════════
   SLIDE · ÓBITOS MATERNOS 2026 (casos em acompanhamento)
   ═══════════════════════════════════════════════════════════════════════════ */
function slideObitosMaternos2026(d: ReportData, variant: 'pactos' | 'pi' = 'pactos'): string | null {
  const rows = d.obitosMaternos2026
  if (!rows?.length) return null
  const tblRows = rows.slice(0, 12).map(r => [String(r.ordem), r.idade, r.municipio, r.causa.length > 50 ? r.causa.substring(0, 48) + '…' : r.causa, r.status])
  return `
  <section class="slide" style="background:${PAPER}">
    ${chrome(fmtLocPI(d), d.mesAno, variant)}
    ${sec(secNum('materna'), C_YELLOW, 'Vigilância', 'Óbitos Maternos — Casos em Acompanhamento', 'Registros de óbito materno no SIM em 2026 · Piauí', variant)}
    <div class="abs fonte-nota" style="left:${IN(0.85)}px; top:${IN(1.45)}px; width:${CW - IN(0.2)}px">Total: ${rows.length} casos · Fonte: SIM/DATASUS</div>
    ${pos(0.75, 1.9, CW / 96, 4.5, tabelaHtml(['#', 'Idade', 'Município', 'Causa (CID)', 'Status'], tblRows, [5, 8, 18, 44, 25], C_YELLOW))}
    ${footer(variant)}
  </section>`
}

/* ═══════════════════════════════════════════════════════════════════════════
   SLIDE · PRINCIPAIS CAUSAS IDENTIFICADAS (2026)
   ═══════════════════════════════════════════════════════════════════════════ */
function slideCausasIdentificadas(variant: 'pactos' | 'pi' = 'pactos') {
  const cats = [
    { color: '#E11D2A', bg: '#FCE9EA', icon: 'heart-pulse', title: 'Hipertensão', sub: 'Síndromes hipertensivas da gestação e puerpério', items: ['Eclâmpsia no puerpério', 'Pré-eclâmpsia não especificada'] },
    { color: '#F97316', bg: '#FDEEE0', icon: 'droplet', title: 'Hemorragia', sub: 'Hemorragias obstétricas', items: ['Hemorragia pós-parto imediato', 'Inércia uterina'] },
    { color: '#0E9DB8', bg: '#E3F4F7', icon: 'biohazard', title: 'Infecção', sub: 'Infecções da gestação e do puerpério', items: ['Infecção puerperal', 'Infecção do trato urinário na gravidez'] },
  ]
  const chips = [
    { txt: 'Doenças do aparelho circulatório', c: '#9333EA', bg: '#F2E6FB' },
    { txt: 'Doenças respiratórias na gravidez', c: '#0EA5B7', bg: '#E0F4F7' },
    { txt: 'Diabetes mellitus tipo 1', c: '#E11D2A', bg: '#FBE6E7' },
    { txt: 'Gravidez ectópica', c: '#F97316', bg: '#FDEEE0' },
    { txt: 'Causa obstétrica não especificada', c: '#2563C9', bg: '#E5EDFB' },
  ]
  const catsHtml = cats.map(cat => `
    <div class="causa-card" style="--cc:${cat.color}; --cbg:${cat.bg}">
      <div class="causa-head">${esc(cat.title)}</div>
      <div class="causa-ico">${lucideIcon(cat.icon, cat.color)}</div>
      <div class="causa-sub">${esc(cat.sub)}</div>
      <div class="causa-items">${cat.items.map(it => `<div class="causa-item"><span></span>${esc(it)}</div>`).join('')}</div>
    </div>`).join('')
  const chipsHtml = chips.map(ch => `<span class="chip" style="background:${ch.bg}; color:${ch.c}; border-color:${ch.c}"><i style="background:${ch.c}"></i>${esc(ch.txt)}</span>`).join('')
  return `
  <section class="slide" style="background:${PAPER}">
    ${chrome('Piauí', '', variant)}
    ${sec(secNum('materna'), C_YELLOW, 'Vigilância', 'Principais Causas Identificadas', 'Análise das declarações de óbito materno — 2026', variant)}
    <div class="abs" style="left:${MX}px; top:${IN(1.45)}px; width:${CW}px; font-size:11px; color:${INK}">Predominância de causas obstétricas diretas nas declarações de óbito materno de 2026.</div>
    <div class="abs causa-row" style="left:${MX}px; top:${IN(1.9)}px; width:${CW}px; height:${IN(3.08)}px">${catsHtml}</div>
    <div class="abs outras-box" style="left:${MX}px; top:${IN(5.04)}px; width:${CW}px; height:${IN(1.78)}px">
      <div class="outras-plus">+</div>
      <div class="outras-title">Outras condições registradas</div>
      <div class="outras-sub">Casos associados a outras complicações clínicas e obstétricas</div>
      <div class="outras-chips">${chipsHtml}</div>
    </div>
    ${footer(variant)}
  </section>`
}

/* ═══════════════════════════════════════════════════════════════════════════
   SLIDE · ESTRATÉGIA PPI
   ═══════════════════════════════════════════════════════════════════════════ */
function slideEstrategia(variant: 'pactos' | 'pi' = 'pactos') {
  const estrategias = [
    { color: C_GREEN, title: 'Estratificação precoce do risco gestacional', desc: 'Identificação oportuna de gestantes de risco ainda no pré-natal da Atenção Primária, com a classificação de risco registrada e atualizada no PPI.' },
    { color: C_TEAL, title: 'Acompanhamento das gestantes de alto risco', desc: 'Monitoramento contínuo e referenciado para serviços especializados, com condutas de obstetrícia de alto risco apoiadas pelo Piauí Saúde Digital.' },
    { color: '#E11D2A', title: 'Linha de Emergência Obstétrica', desc: 'Acionamento imediato diante de sinais de gravidade — hemorragia, hipertensão grave e infecção/sepse —, com regulação ágil de leito e transporte para a maternidade de referência.' },
    { color: C_PURPLE, title: 'Piauí Saúde Digital · Telemedicina', desc: 'Telemedicina conectada a todos os hospitais estaduais: teleconsulta, telediagnóstico e segunda opinião especializada para condutas obstétricas sem deslocamento da família.' },
    { color: C_YELLOW, title: 'Vigilância ativa do puerpério', desc: 'Acompanhamento sistemático no pós-parto — principal janela dos óbitos maternos tardios — para identificação precoce de complicações.' },
    { color: C_ORANGE, title: 'Monitoramento em tempo real', desc: 'Casos acompanhados pela Plataforma Piauí Primeira Infância, com dados atualizados e rastreabilidade individual de cada gestante.' },
    { color: C_NAVY, title: 'Integração entre serviços', desc: 'Conexão entre Atenção Primária, maternidades e serviços especializados para intervenções oportunas em toda a rede de cuidado.' },
  ]
  const cardsHtml = estrategias.map((e, i) => `
    <div class="estr-card" style="border-left-color:${e.color}">
      <div class="estr-badge" style="background:${e.color}">${i + 1}</div>
      <div class="estr-title">${esc(e.title)}</div>
      <div class="estr-desc">${esc(e.desc)}</div>
    </div>`).join('')
  return `
  <section class="slide" style="background:${PAPER}">
    ${chrome('Piauí', '', variant)}
    ${sec(secNum('materna'), C_YELLOW, 'Vigilância', 'Estratégia PPI', 'Ações para redução da mortalidade materna', variant)}
    <div class="abs estr-list" style="left:${MX}px; top:${IN(1.46)}px; width:${CW}px">${cardsHtml}</div>
    ${footer(variant)}
  </section>`
}

/* ═══════════════════════════════════════════════════════════════════════════
   SLIDE 6 · MORTALIDADE INFANTIL
   ═══════════════════════════════════════════════════════════════════════════ */
function slideInfantil(d: ReportData, variant: 'pactos' | 'pi' = 'pactos') {
  const isEst = d.escopo === 'estadual'
  const comps: { l: string; v: number | null; e: 'brasil' | 'piaui' | 'municipio' }[] = isEst
    ? [{ l: 'Brasil', v: d.infBrasil, e: 'brasil' }, { l: 'Piauí', v: d.infMun, e: 'piaui' }]
    : [{ l: 'Brasil', v: d.infBrasil, e: 'brasil' }, { l: 'Piauí', v: d.infPiaui, e: 'piaui' }, { l: d.municipio, v: d.infMun, e: 'municipio' }]
  const cw = isEst ? 4.5 : 3.3
  return `
  <section class="slide" style="background:${PAPER}">
    ${chrome(fmtLocPI(d), d.mesAno, variant)}
    ${sec(secNum('infantil'), C_YELLOW, 'Vigilância', 'Mortalidade Infantil', `Comparativo Brasil × Piauí${isEst ? '' : ` × ${d.municipio}`} · óbitos por grupo etário e causas evitáveis`, variant)}
    <div class="abs comp-row" style="left:${MX}px; top:${IN(1.47)}px; width:${CW}px; height:${IN(2.08)}px">
      ${comps.map(c => `<div style="width:${IN(cw)}px">${compCard(c.l, dec(c.v), 'óbitos / 1.000 NV', c.e)}</div>`).join('')}
    </div>
    ${d.infAnoRecente ? pos(0.75, 3.6, CW / 96, 0.3, fonteMini(`Dados referentes ao ano de ${d.infAnoRecente} · Fonte: SIM/DATASUS (Ministério da Saúde).`, C_YELLOW)) : ''}
    ${d.infTable.length ? `
    <div class="abs" style="left:${MX}px; top:${IN(3.98)}px; width:${CW}px; font-size:11px; font-weight:700; color:${INK}">Óbitos por grupo etário e causas evitáveis${d.infAnoRecente ? ` (${d.infAnoRecente})` : ''}</div>
    ${pos(0.75, 4.3, CW / 96, 1.5, tabelaHtml(['Grupo etário', 'Óbitos totais', 'Causas evitáveis', '% evitáveis'], d.infTable.map(r => [r.grupo, fmt(r.obitos), fmt(r.evitaveis), pct(r.pctEvit)]), [30, 20, 25, 25], C_YELLOW))}` : ''}
    ${footer(variant)}
  </section>`
}

/* ═══════════════════════════════════════════════════════════════════════════
   SLIDE · MORTALIDADE INFANTIL — DADOS PARCIAIS 2026
   Repasse manual da coordenação — mesmos números estáticos de presentationTemplate.ts.
   ═══════════════════════════════════════════════════════════════════════════ */
function slideObitosInfantis2026(d: ReportData, variant: 'pactos' | 'pi' = 'pactos') {
  const sw = (CW / 96 - 1.0) / 3
  return `
  <section class="slide" style="background:${PAPER}">
    ${chrome(fmtLocPI(d), d.mesAno, variant)}
    ${sec(secNum('infantil'), C_YELLOW, 'Vigilância', 'Mortalidade Infantil — Dados Parciais 2026', 'Óbitos infantis por componente e principais causas · Piauí, jan–jun/2026', variant)}
    ${pos(0.75, 1.4, sw, 1.18, statCard('Nascidos vivos', fmt(17571), 'Jan–Jun 2026', C_PURPLE))}
    ${pos(0.75 + sw + 0.5, 1.4, sw, 1.18, statCard('Óbitos infantis', fmt(244), 'Jan–Jun 2026', ORANGE))}
    ${pos(0.75 + (sw + 0.5) * 2, 1.4, sw, 1.18, statCard('Taxa de mortalidade infantil', dec((244 / 17571) * 1000), 'óbitos / 1.000 NV', C_YELLOW))}
    <div class="abs" style="left:${MX}px; top:${IN(2.7)}px; width:${CW}px; font-size:11px; font-weight:700; color:${INK}">Óbitos por componente etário</div>
    ${pos(0.75, 3.0, CW / 96, 1.3, tabelaHtml(['Componente', 'Óbitos', '% do total'], [
      ['Neonatal precoce (0–6 dias)', '112', '46%'], ['Neonatal tardio (7–27 dias)', '34', '14%'],
      ['Pós-neonatal (28–364 dias)', '98', '40%'], ['Total', '244', '100%'],
    ], [50, 25, 25], C_YELLOW))}
    <div class="abs" style="left:${MX}px; top:${IN(4.55)}px; width:${CW}px; font-size:11px; font-weight:700; color:${INK}">Principais causas de óbito (CID-10) · jan–jun/2026</div>
    ${pos(0.75, 4.85, CW / 96, 1.6, tabelaHtml(['Causa (CID-10)', 'Óbitos'], [
      ['Q249 — Malformação não especificada do coração', '13'], ['P000 — Transtornos maternos hipertensivos', '13'],
      ['P369 — Septicemia bacteriana do recém-nascido', '11'], ['P011 — Ruptura prematura das membranas', '8'],
      ['P240 — Aspiração neonatal de mecônio', '6'], ['P021 — Descolamento de placenta e hemorragia', '6'],
    ], [80, 20], C_YELLOW))}
    <div class="abs" style="left:${MX}px; top:${IN(6.62)}px; width:${CW}px; font-size:8px; font-style:italic; color:${MUTED}; line-height:1.3">Dado parcial até 30/06/2026 · repasse manual da coordenação (SIM ainda não fechou a base de 2026). Julho/2026 já soma 51 óbitos adicionais (28 neonatal precoce, 10 tardio, 13 pós-neonatal), ainda não incorporados a este total.</div>
    ${footer(variant)}
  </section>`
}

/* ═══════════════════════════════════════════════════════════════════════════
   SLIDE 7 · NUTRIÇÃO
   ═══════════════════════════════════════════════════════════════════════════ */
function slideNutricao(d: ReportData, n: ReportNarrative, variant: 'pactos' | 'pi' = 'pactos') {
  return `
  <section class="slide" style="background:${PAPER}">
    ${chrome(fmtLocPI(d), d.mesAno, variant)}
    ${sec(secNum('nutricao'), C_PURPLE, 'Nutrição', 'Estado Nutricional das Crianças', 'Distribuição por peso e indicadores antropométricos', variant)}
    ${d.pesoDist.length ? `
    <div class="abs" style="left:${MX}px; top:${IN(1.5)}px; width:${IN(6.0)}px; font-size:11px; font-weight:700; color:${INK}">Distribuição por classificação de peso</div>
    ${pos(0.75, 1.86, 6.0, 4.64, tabelaHtml(['Classificação', 'Crianças', '%'], d.pesoDist.map(p => [p.label, fmt(p.n), pct(p.pct)]), [50, 27, 23], C_PURPLE))}` : ''}
    <div class="abs" style="left:${IN(7.2)}px; top:${IN(1.5)}px; width:${CW - IN(6.45)}px; font-size:11px; font-weight:700; color:${INK}">Avaliações antropométricas com dados</div>
    ${pos(7.2, 1.86, PW / 96 - 7.2 - 0.75, 1.18, statCard('Estatura / altura', fmt(d.estaturaComDados), pct(d.estaturaPct) + ' das avaliadas', C_GREEN))}
    ${pos(7.2, 3.1, PW / 96 - 7.2 - 0.75, 1.18, statCard('IMC', fmt(d.imcN), pct(d.imcPct) + ' das avaliadas', C_TEAL))}
    ${pos(7.2, 4.34, PW / 96 - 7.2 - 0.75, 1.18, statCard('Perímetro cefálico', fmt(d.cefalicoComDados), pct(d.cefalicoPct) + ' das avaliadas', C_NAVY))}
    ${n.notas?.nutricao ? `<div class="abs apont-inline muted" style="left:${MX}px; top:${IN(6.05)}px; width:${CW}px" data-editable data-apont="nutricao">${esc(n.notas.nutricao)}</div>` : ''}
    ${footer(variant)}
  </section>`
}

/* ═══════════════════════════════════════════════════════════════════════════
   SLIDE 8 · EDUCAÇÃO (resumo dentro da apresentação Geral — não confundir com
   a apresentação de Educação separada, gerar-apresentacao-educacao)
   ═══════════════════════════════════════════════════════════════════════════ */
function slideEducacao(d: ReportData, n: ReportNarrative, variant: 'pactos' | 'pi' = 'pactos') {
  const sw = (CW / 96 - 0.4) / 2
  return `
  <section class="slide" style="background:${PAPER}">
    ${chrome(fmtLocPI(d), d.mesAno, variant)}
    ${sec(secNum('educacao'), C_GREEN, 'Educação', 'Educação e Matrícula Escolar', 'Crianças de 0 a 6 anos · rede pública (PPI)', variant)}
    ${pos(0.75, 1.5, sw, 1.18, statCard('Matriculados', fmt(d.matriculados), `${pct(d.pctMatriculados)} · rural: ${fmt(d.matRural)}`, C_GREEN))}
    ${pos(0.75 + sw + 0.4, 1.5, sw, 1.18, statCard('Sem matrícula registrada', fmt(d.naoMatriculados), `${pct(d.pctNaoMatriculados)} · rural: ${fmt(d.naoRural)}`, ORANGE))}
    ${d.bncc ? `
    <div class="abs" style="left:${MX}px; top:${IN(3.0)}px; width:${CW}px; font-size:11px; font-weight:700; color:${INK}">Avaliações BNCC e encaminhamentos</div>
    ${pos(0.75, 3.36, CW / 96, 1.3, tabelaHtml(['Indicador', 'Total', '%'], [
      ['Alunos avaliados (BNCC, até o 2º ano EF)', fmt(d.bncc.avaliadas), '—'],
      ['Encaminhadas à Saúde', fmt(d.bncc.encamSaude), pct(d.bncc.pctSaude)],
      ['Encaminhadas à Assistência', fmt(d.bncc.encamAssist), pct(d.bncc.pctAssist)],
    ], [50, 27, 23], C_GREEN))}` : ''}
    <div class="abs alerta-box" style="left:${MX}px; top:${IN(5.0)}px; width:${CW}px; height:${IN(0.9)}px">
      <div class="alerta-texto" style="top:14px" data-editable data-apont="educacao">${esc(n.notas?.educacao || 'Os dados de matrícula refletem a rede pública integrada ao PPI. Crianças sem registro podem estar na rede privada ou em plataformas não integradas — verifique antes de qualquer conclusão.')}</div>
    </div>
    ${footer(variant)}
  </section>`
}

/* ═══════════════════════════════════════════════════════════════════════════
   SLIDE 9 · COBERTURA VACINAL
   ═══════════════════════════════════════════════════════════════════════════ */
function slideVacinas(d: ReportData, variant: 'pactos' | 'pi' = 'pactos') {
  /* 5 colunas (era 4) + altura de linha calculada pra caber TODOS os grupos e
     TODAS as vacinas de cada grupo — antes cortava (slice de 8 por grupo +
     área fixa de 4.85in com overflow:hidden escondia o resto em silêncio) —
     mesmo cálculo de addSlideVacinasPI em presentationTemplate.ts, pra
     preview e .pptx baterem (fix 2026-09-28, pedido do usuário) */
  /* espaçamentos enxutos (mesmos valores de addSlideVacinasPI em
     presentationTemplate.ts) — sobra mais orçamento vertical pro card em si,
     que é o que precisa ficar maior (fix 2026-09-28, pedido do usuário) */
  const cols = 5
  const titleH = 17, titleGap = 4, rowGap = 8, groupGap = 5, cardHDefault = 82
  const availTop = 1.55, availBottom = 7.05
  const totalRows = d.vacinaGrupos.reduce((sum, g) => sum + Math.ceil(g.items.length / cols), 0)
  const fixedHIn = d.vacinaGrupos.length * (titleH + titleGap + groupGap) / 96
  const chRawIn = totalRows > 0 ? (availBottom - availTop - fixedHIn) / totalRows - rowGap / 96 : cardHDefault / 96
  const cardH = Math.round(Math.max(0.5, Math.min(cardHDefault / 96, chRawIn)) * 96)
  const scrollH = availBottom - availTop

  const groupsHtml = d.vacinaGrupos.map(g => `
    <div class="vac-group-title">${esc(g.titulo.toUpperCase())}</div>
    <div class="vac-grid">${g.items.map(v => vacinaCardHtml(v.label, v.pct, d.vacAno ?? '', cardH)).join('')}</div>`).join('')
  return `
  <section class="slide" style="background:${PAPER}">
    ${chrome(fmtLocPI(d), d.mesAno, variant)}
    ${sec(secNum('vacinal'), C_TEAL, 'Imunização', 'Cobertura Vacinal', `Crianças de 0 a 6 anos · calendário básico${d.vacAno ? ` · ${d.vacAno}` : ''} · Fonte: RNDS`, variant)}
    <div class="abs" style="left:${MX}px; top:${IN(1.35)}px; width:${CW}px; font-size:8px; font-style:italic; color:${MUTED}">A cobertura vacinal é um índice e pode ultrapassar 100%. Cartões em verde indicam cobertura ≥ 80%.</div>
    <div class="abs vac-scroll" style="left:${MX}px; top:${IN(availTop)}px; width:${CW}px; height:${IN(scrollH)}px">${groupsHtml}</div>
    ${footer(variant)}
  </section>`
}

/* ═══════════════════════════════════════════════════════════════════════════
   SLIDE 10 · INSIGHTS
   ═══════════════════════════════════════════════════════════════════════════ */
function slideInsights(n: ReportNarrative, d: ReportData, variant: 'pactos' | 'pi' = 'pactos') {
  const cards = n.insights.slice(0, 3).map((ins, i) => insightCardFull(i + 1, ins.titulo, ins.texto)).join('')
  return `
  <section class="slide" style="background:${PAPER}">
    ${chrome(fmtLocPI(d), d.mesAno, variant)}
    ${sec(secNum('insights'), C_GOLD, 'Inteligência', 'Orientações e Insights', variant === 'pi' ? 'Recomendações estratégicas com base nos dados' : 'Recomendações estratégicas com base nos dados (Pacto pelas Crianças)', variant)}
    <div class="abs insight-full-col" style="left:${MX}px; top:${IN(1.45)}px; width:${CW}px">${cards}</div>
    ${footer(variant)}
  </section>`
}

/* ═══════════════════════════════════════════════════════════════════════════
   SLIDE 11 · CARTA
   ═══════════════════════════════════════════════════════════════════════════ */
function slideCarta(n: ReportNarrative, d: ReportData, variant: 'pactos' | 'pi' = 'pactos') {
  const isEst = d.escopo === 'estadual'
  return `
  <section class="slide" style="background:${PAPER}">
    ${chrome(fmtLocPI(d), d.mesAno, variant)}
    ${sec(secNum('carta'), C_GREEN, 'Compromisso', variant === 'pi' ? `Carta ${isEst ? 'ao Estado' : 'ao Município'}` : `Carta do Pacto ${isEst ? 'ao Estado' : 'ao Município'}`, 'Reconhecimento e recomendações para gestores locais', variant)}
    ${pos(0.75, 1.55, CW / 96, 2.65, cartaBoxSeg(n.cartaBullets, variant))}
    <div class="abs" style="left:${MX}px; top:${IN(6.4)}px; width:${CW}px; font-size:8px; font-style:italic; color:${MUTED}">Fontes: PPI — Piauí Primeira Infância · SIM (DATASUS/MS) · RNDS / SI-PNI.</div>
    ${footer(variant)}
  </section>`
}

/* ═══════════════════════════════════════════════════════════════════════════
   SLIDE EXTRA · RECOMENDAÇÕES DE IA POR TÓPICO
   ═══════════════════════════════════════════════════════════════════════════ */
function slideRecomendacoes(d: ReportData, rec: RecomendacaoTopico, accent: string, variant: 'pactos' | 'pi' = 'pactos') {
  const probs = rec.problemas.length ? rec.problemas : ['Os indicadores deste tópico estão dentro do esperado para o recorte analisado.']
  const recs = rec.recomendacoes.length ? rec.recomendacoes : ['Manter o acompanhamento e os registros atualizados na plataforma PPI.']
  return `
  <section class="slide" style="background:linear-gradient(160deg, ${NAVY} 0%, ${NAVY2} 55%, ${NAVY_DEEP} 100%)">
    <div class="rec-glow" style="background:${accent}"></div>
    <div class="rec-strip" style="background:${STRIP6_CSS}"></div>
    <div class="abs" style="left:${MX}px; top:${IN(0.5)}px; width:${CW}px; font-size:11px; font-weight:700; letter-spacing:1.8px; color:${accent}">INTELIGÊNCIA · RECOMENDAÇÕES</div>
    <div class="abs" style="left:${MX}px; top:${IN(0.8)}px; width:${CW}px; font-size:26px; font-weight:700; color:${SURFACE}">Recomendações — ${esc(rec.titulo)}</div>
    <div class="abs" style="left:${MX}px; top:${IN(1.52)}px; width:${CW}px; font-size:9px; font-style:italic; color:${WHITE_55}">Análise gerada por IA a partir dos dados reais consolidados deste recorte.</div>
    <div class="abs rec-col" style="left:${MX}px; top:${IN(2.0)}px; width:${IN((CW / 96 - 0.5) / 2)}px; height:${IN(4.7)}px; border-left-color:${YELLOW}">
      <div class="rec-col-title" style="color:${YELLOW}">PONTOS DE ATENÇÃO IDENTIFICADOS</div>
      <ul class="rec-list">${probs.slice(0, 6).map(p => `<li>${esc(p)}</li>`).join('')}</ul>
    </div>
    <div class="abs rec-col" style="left:${MX + IN((CW / 96 - 0.5) / 2 + 0.5)}px; top:${IN(2.0)}px; width:${IN((CW / 96 - 0.5) / 2)}px; height:${IN(4.7)}px; border-left-color:${GREEN_L}">
      <div class="rec-col-title" style="color:${GREEN_L}">CONDUTAS RECOMENDADAS</div>
      <ul class="rec-list rec-list-arrow">${recs.slice(0, 6).map(r => `<li>${esc(r)}</li>`).join('')}</ul>
    </div>
    ${footer(variant)}
  </section>`
}

/* ═══════════════════════════════════════════════════════════════════════════
   IMPLANTAÇÃO DA PLATAFORMA PPI — profissionais, unidades, solicitações
   ═══════════════════════════════════════════════════════════════════════════ */
const IMPL_COR_SAUDE = C_GREEN, IMPL_COR_EDUC = C_TEAL, IMPL_COR_ASSIST = C_ORANGE
const implAreaColor = (area: string) => {
  const a = norm(area)
  if (a.includes('saude')) return IMPL_COR_SAUDE
  if (a.includes('educ')) return IMPL_COR_EDUC
  if (a.includes('assist')) return IMPL_COR_ASSIST
  return C_NAVY
}
/* card de total + 3 cards de área, todos na MESMA linha (fix 2026-09-28 —
   total ficava numa linha própria acima, a pedido do usuário) */
function implPorArea(totalLabel: string, totalValue: number, totalCaption: string, tituloBloco: string, saude: number, educacao: number, assistencia: number) {
  const total = saude + educacao + assistencia || 1
  const gap = 0.3
  const cardW = (CW / 96 - gap * 3) / 4
  const cards: [string, number, string][] = [[totalLabel, totalValue, C_NAVY], ['Saúde', saude, IMPL_COR_SAUDE], ['Educação', educacao, IMPL_COR_EDUC], ['Assistência Social', assistencia, IMPL_COR_ASSIST]]
  const cardsHtml = cards.map(([lbl, v, cor], i) =>
    pos(0.75 + i * (cardW + gap), 1.5, cardW, 1.18, statCard(lbl, fmt(v), i === 0 ? totalCaption : `${pct(v / total * 100)} do total`, cor))).join('')
  const bars = barsList([{ label: 'Saúde', value: saude, color: IMPL_COR_SAUDE }, { label: 'Educação', value: educacao, color: IMPL_COR_EDUC }, { label: 'Assistência Social', value: assistencia, color: IMPL_COR_ASSIST }], fmt, total)
  return `${cardsHtml}
    ${pos(0.75, 2.85, CW / 96, 0.62 + 3 * 0.5 + 0.14, cardWrap(tituloBloco, C_TEAL, bars))}`
}

function slideImplProfissionais(d: ReportData, variant: 'pactos' | 'pi' = 'pactos'): string | null {
  const im = d.implantacao
  if (!im) return null
  const pa = im.profissionais.porArea
  return `
  <section class="slide" style="background:${PAPER}">
    ${chrome(fmtLocPI(d), d.mesAno, variant)}
    ${sec(secNum('implantacao'), C_TEAL, 'Implantação', 'Profissionais Cadastrados no PPI', 'Adesão dos profissionais à plataforma, por área de atuação', variant)}
    ${implPorArea('Total de profissionais', pa.total, 'profissionais cadastrados na plataforma PPI', 'Profissionais por área de atuação', pa.saude, pa.educacao, pa.assistencia)}
    ${pos(0.75, 6.1, CW / 96, 0.6, fonteBox('Profissionais cadastrados — Plataforma PPI (Piauí Primeira Infância). Área = área de atuação do profissional.', C_TEAL))}
    ${footer(variant)}
  </section>`
}

function slideImplUnidades(d: ReportData, variant: 'pactos' | 'pi' = 'pactos'): string | null {
  const im = d.implantacao
  if (!im) return null
  const ua = im.unidades.porArea
  return `
  <section class="slide" style="background:${PAPER}">
    ${chrome(fmtLocPI(d), d.mesAno, variant)}
    ${sec(secNum('implantacao'), C_TEAL, 'Implantação', 'Unidades Cadastradas no PPI', 'Cobertura de unidades na plataforma, por área de atuação', variant)}
    ${implPorArea('Total de unidades', im.unidades.total, 'unidades cadastradas na plataforma PPI', 'Unidades por área de atuação', ua.saude, ua.educacao, ua.assistencia)}
    ${pos(0.75, 6.1, CW / 96, 0.6, fonteBox('Unidades cadastradas — Plataforma PPI (Piauí Primeira Infância). Área = área de atuação da unidade.', C_TEAL))}
    ${footer(variant)}
  </section>`
}

function slideImplSolicitacoes(d: ReportData, variant: 'pactos' | 'pi' = 'pactos'): string | null {
  const im = d.implantacao
  if (!im) return null
  const isEst = d.escopo === 'estadual'
  const sol = im.solicitacoes
  const colW = isEst ? 5.7 : CW / 96
  const areas = [...sol.porArea].sort((a, b) => b.total - a.total)
  return `
  <section class="slide" style="background:${PAPER}">
    ${chrome(fmtLocPI(d), d.mesAno, variant)}
    ${sec(secNum('implantacao'), C_TEAL, 'Implantação', 'Solicitações de Cadastro', `Pedidos de cadastro na plataforma por área de atuação${isEst ? ' e por território' : ''}`, variant)}
    ${pos(0.75, 1.5, isEst ? colW : colW / 2 - 0.2, 1.18, statCard('Total de solicitações', fmt(sol.total), 'pedidos de cadastro registrados', C_TEAL))}
    ${pos(0.75, 2.85, colW, 0.62 + Math.max(areas.length, 1) * 0.5 + 0.14, cardWrap('Solicitações por área de atuação', C_TEAL, areas.length
      ? barsList(areas.map(a => ({ label: fmtLabel(a.area), value: a.total, color: implAreaColor(a.area) })), fmt)
      : `<div style="font-size:9.5px; font-style:italic; color:${MUTED}">Sem solicitações por área no período.</div>`))}
    ${isEst ? (() => {
      const terrs = [...sol.porTerritorio].sort((a, b) => b.total - a.total).slice(0, 14)
      const colR = 0.75 + colW + 0.45, colRW = PW / 96 - colR - 0.75
      return `
      <div class="abs" style="left:${IN(colR)}px; top:${IN(1.5)}px; width:${IN(colRW)}px; font-size:11px; font-weight:700; color:${INK}">Solicitações por território</div>
      ${terrs.length
        ? pos(colR, 1.9, colRW, 4.0, tabelaHtml(['Território', 'Solicitações'], terrs.map(t => [t.territorio, fmt(t.total)]), [64, 36], C_TEAL))
        : `<div class="abs" style="left:${IN(colR)}px; top:${IN(1.9)}px; width:${IN(colRW)}px; font-size:9.5px; font-style:italic; color:${MUTED}">Sem solicitações por território no período.</div>`}`
    })() : ''}
    ${pos(0.75, 6.1, CW / 96, 0.6, fonteBox(`Solicitações de cadastro — Plataforma PPI (Piauí Primeira Infância). Área = área de atuação${isEst ? '; território = agregação geográfica' : ''}.`, C_TEAL))}
    ${footer(variant)}
  </section>`
}

/* ═══════════════════════════════════════════════════════════════════════════
   CSS
   ═══════════════════════════════════════════════════════════════════════════ */
const STYLE = `
  @page { size: 13.333in 7.5in; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { background: #d7dbe2; }
  body { font-family: ${FONT}; }
  .slide { position: relative; width: ${PW}px; height: ${PH}px; overflow: hidden; margin: 30px auto; border-radius: 10px; page-break-after: always; break-after: page; }
  .slide:last-child { page-break-after: auto; break-after: auto; }

  .topbar { position: absolute; left: 0; top: 0; width: 100%; height: 33px; background: ${NAVY_DEEP}; display: flex; align-items: center; justify-content: space-between; padding: 0 ${MX}px; }
  .topbar-brand { font-size: 8px; font-weight: 700; letter-spacing: 1.2px; color: ${WHITE_70}; }
  .topbar-loc { font-size: 8px; font-weight: 700; letter-spacing: 0.6px; color: ${WHITE_55}; }
  .brand-strip { position: absolute; left: 0; top: 33px; width: 100%; height: 6px; background: ${STRIP6_CSS}; }

  .sec { position: absolute; left: 0; top: ${IN(0.4)}px; width: 100%; height: ${IN(0.92)}px; display: flex; align-items: center; overflow: hidden; border-top: 3px solid transparent; }
  .sec-glow { position: absolute; right: -40px; top: -40px; width: 180px; height: 180px; border-radius: 50%; opacity: .08; }
  .sec-num { position: relative; width: 56px; height: 56px; margin-left: ${MX}px; border-radius: 50%; border: 1.5px solid; background: rgba(255,255,255,.06); display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: 700; flex-shrink: 0; }
  .sec-text { margin-left: 22px; }
  .sec-kicker { font-size: 10px; font-weight: 700; letter-spacing: 2px; margin-bottom: 4px; }
  .sec-title { font-size: 20px; font-weight: 700; color: ${SURFACE}; letter-spacing: -0.2px; }
  .sec-sub { font-size: 10px; color: ${WHITE_78}; margin-top: 4px; }

  .footer { position: absolute; left: 0; top: ${IN(7.1)}px; width: 100%; height: ${IN(0.4)}px; background: ${NAVY_DEEP}; display: flex; align-items: center; justify-content: space-between; padding: 0 ${MX}px; }
  .footer-strip { position: absolute; left: 0; top: ${IN(7.1)}px; width: 100%; height: 3px; background: ${STRIP6_CSS}; }
  .footer-brand { font-size: 9px; font-weight: 700; color: ${WHITE_70}; }
  .footer-label { font-size: 9px; color: ${WHITE_55}; }

  .abs { position: absolute; }
  [data-editable] { }
  [contenteditable="true"] { outline: 1.5px dashed ${GOLD}; border-radius: 4px; }

  .fonte-box { width: 100%; height: 100%; background: ${SURFACE}; border: 1px solid ${LINE}; border-left-width: 4px; border-radius: 8px; padding: 8px 14px; }
  .fonte-label { font-size: 7px; font-weight: 700; color: ${MUTED}; }
  .fonte-texto { font-size: 8.5px; color: ${MUTED}; margin-top: 4px; }
  .fonte-nota { font-size: 8px; font-style: italic; color: ${MUTED}; }
  .fonte-mini { width: 100%; height: 100%; background: ${SURFACE}; border: 1px solid ${LINE}; border-left-width: 4px; border-radius: 6px; padding: 0 14px; display: flex; align-items: center; font-size: 8px; font-style: italic; color: ${MUTED}; box-sizing: border-box; }

  .apont-inline { font-size: 9.5px; font-style: italic; color: ${INK}; line-height: 1.3; }
  .apont-inline.muted { font-size: 8.5px; color: ${MUTED}; }

  /* ── destaque / stat / comp cards ── */
  .panorama-cards { display: flex; gap: .32in; }
  .destaque-card { position: relative; flex: 1; background: ${SURFACE}; border: 1px solid ${LINE}; border-radius: 13px; padding: 18px 17px 14px; }
  .destaque-dot { position: absolute; left: 10px; top: 0; width: calc(100% - 20px); height: 5px; background: var(--ac); border-radius: 3px; }
  .destaque-k { font-size: 10.5px; font-weight: 700; color: ${MUTED}; }
  .destaque-v { font-size: 30px; font-weight: 700; color: ${INK}; margin-top: 10px; letter-spacing: -.4px; }
  .destaque-under { width: 48px; height: 3px; border-radius: 2px; background: var(--ac); margin-top: 8px; }
  .destaque-c { font-size: 9.5px; color: ${MUTED}; margin-top: 5px; }

  .stat-card { position: relative; width: 100%; height: 100%; background: ${SURFACE}; border: 1px solid ${LINE}; border-radius: 10px; padding: 14px 14px 10px 24px; }
  .stat-bar { position: absolute; left: 4px; top: 10px; bottom: 10px; width: 6px; background: var(--ac); border-radius: 3px; }
  .stat-label { font-size: 10.5px; font-weight: 700; color: ${MUTED}; }
  .stat-value { font-size: 27px; font-weight: 700; color: ${INK}; margin-top: 6px; letter-spacing: -.3px; }
  .stat-under { width: 46px; height: 3px; border-radius: 2px; background: var(--ac); margin-top: 6px; }
  .stat-sub { font-size: 9.5px; color: ${MUTED}; margin-top: 3px; }

  .comp-row { display: flex; gap: .5in; align-items: center; justify-content: center; background: ${SURFACE}; border: 1px solid ${LINE}; border-radius: 10px; }
  .comp-card { position: relative; height: 1.55in; border-radius: 8px; border: 1px solid; padding-top: 14px; text-align: center; }
  .comp-tick { position: absolute; left: 50%; top: 14px; width: 62px; height: 4px; border-radius: 2px; transform: translateX(-31px); }
  .comp-local { font-size: 10px; font-weight: 700; letter-spacing: 1.2px; margin-top: 24px; }
  .comp-taxa { font-size: 38px; font-weight: 700; margin-top: 8px; letter-spacing: -.5px; }
  .comp-under { width: 54px; height: 3px; border-radius: 2px; margin: 10px auto 0; }
  .comp-unidade { font-size: 9px; color: ${MUTED}; margin-top: 6px; }

  .pi-table { width: 100%; border-collapse: collapse; font-family: ${FONT}; border-top: 3px solid; }
  .pi-table th { background: ${NAVY}; color: ${SURFACE}; font-size: 9px; font-weight: 700; letter-spacing: 0.5px; padding: 7px 8px; }
  .pi-table td { font-size: 10px; padding: 6px 8px; border-bottom: 1px solid ${LINE2}; }

  .barlist { display: flex; flex-direction: column; gap: 4px; height: 100%; justify-content: center; --bfx-label: 34%; --bfx-end: 120px; --bfx-h: 12px; --bfx-font: 11px; --bfx-num: 13px; --bfx-pct: 10px; }
  .barlist .bar-row.fxb { height: 34px; margin-bottom: 0; }
${BAR_FX_SLIDE_CSS}${BAR_FX_CSS}

  .chart-card { width: 100%; height: 100%; background: ${SURFACE}; border: 1px solid ${LINE}; border-radius: 6px; padding: 10px 14px; display: flex; flex-direction: column; }
  .chart-title { font-size: 11px; font-weight: 700; color: ${INK}; }
  .chart-underline { width: 32px; height: 3px; border-radius: 2px; margin-top: 6px; }
  .chart-body { flex: 1; min-height: 0; margin-top: 4px; position: relative; }
  .chart-body svg { width: 100%; height: 100%; display: block; }
  .chart-legend { position: absolute; right: 0; top: -30px; display: flex; gap: 12px; }
  .legend-item { font-size: 10px; font-weight: 700; color: ${MUTED}; display: flex; align-items: center; gap: 5px; }
  .legend-dot { width: 10px; height: 10px; border-radius: 3px; display: inline-block; }

  .alerta-box { position: relative; background: ${GREEN_BG}; border: 1px solid #AEDDCD; border-left: 6px solid ${GREEN}; border-radius: 8px; padding: 12px 22px; }
  .alerta-title { font-size: 11px; font-weight: 700; color: ${NAVY_DEEP}; }
  .alerta-texto { position: relative; top: 6px; font-size: 10px; color: ${INK}; line-height: 1.3; }

  /* ── vacinas ── */
  .vac-group-title { font-size: 8px; font-weight: 700; letter-spacing: .3px; color: ${INK}; margin-top: 5px; }
  .vac-group-title:first-child { margin-top: 0; }
  .vac-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin-top: 4px; }
  .vacina-card { position: relative; border-radius: 8px; overflow: hidden; box-sizing: border-box; }
  .vacina-foot { position: absolute; left: 0; bottom: 0; width: 100%; }
  .vacina-dot { position: absolute; border-radius: 50%; background: rgba(255,255,255,.5); border: 1px solid rgba(255,255,255,.7); }
  .vacina-label { font-weight: 700; color: ${SURFACE}; }
  .vacina-pct { font-weight: 700; color: ${SURFACE}; letter-spacing: -.3px; }
  .vacina-ano { position: relative; z-index: 1; font-weight: 700; color: ${WHITE_78}; letter-spacing: .4px; }
  /* overflow:hidden fica só como rede de segurança — o cálculo de altura em
     slideVacinas() já garante que tudo cabe sem cortar (fix 2026-09-28) */
  .vac-scroll { overflow: hidden; }

  /* ── insights (empilhados, largura total) ── */
  .insight-full-col { display: flex; flex-direction: column; gap: .1in; }
  .insight-full { position: relative; display: flex; gap: 16px; background: ${NAVY_DEEP}; border-radius: 10px; padding: 16px 22px; height: 1.22in; overflow: hidden; }
  .insight-full-glow { position: absolute; right: -.5in; top: -.5in; width: 1.3in; height: 1.3in; border-radius: 50%; background: ${ORANGE}; opacity: .08; }
  .insight-full-badge { position: relative; flex-shrink: 0; width: 46px; height: 46px; border-radius: 9px; background: ${ORANGE}; color: ${SURFACE}; display: flex; align-items: center; justify-content: center; font-size: 15px; font-weight: 700; }
  .insight-full-body { position: relative; flex: 1; min-width: 0; }
  .insight-full-titulo { font-size: 13px; font-weight: 700; color: ${SURFACE}; }
  .insight-full-under { width: 38px; height: 2.5px; background: ${ORANGE}; border-radius: 2px; margin-top: 6px; }
  .insight-full-texto { font-size: 11px; color: ${WHITE_78}; margin-top: 8px; line-height: 1.25; }

  /* ── carta (barra segmentada) ── */
  .carta-box-seg { position: relative; width: 100%; height: 100%; background: ${NAVY_DEEP}; border-radius: 8px; padding: 20px 40px; overflow: hidden; }
  .carta-seg-bar { position: absolute; left: 0; top: 0; width: 7px; height: 100%; display: flex; flex-direction: column; }
  .carta-seg-bar span { flex: 1; }
  .carta-box-title { font-size: 14px; font-weight: 700; color: ${SURFACE}; }
  .carta-box-under { width: 45px; height: 2.5px; background: ${GREEN_L}; border-radius: 2px; margin-top: 8px; }
  .carta-bullets { margin-top: 18px; display: flex; flex-direction: column; gap: 9px; }
  .carta-bullet { font-size: 11px; color: ${WHITE_90}; }
  /* dentro do carta-box-seg (fundo navy escuro) — cores claras, não as
     escuras de quando ficava solta sobre o PAPER (fix 2026-09-28) */
  .carta-sig { display: flex; align-items: center; gap: 14px; margin-top: 20px; }
  .carta-sig-av { width: 48px; height: 48px; flex-shrink: 0; border-radius: 50%; background: ${PINK}; color: ${SURFACE}; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 700; }
  .carta-sig-name { font-size: 13px; font-weight: 700; color: ${SURFACE}; white-space: nowrap; }
  .carta-sig-role { font-size: 9.5px; color: ${WHITE_78}; white-space: nowrap; margin-top: 2px; }

  /* ── recomendações (slide navy dedicado) ── */
  .rec-glow { position: absolute; right: -1.2in; top: -.6in; width: 3.6in; height: 3.6in; border-radius: 50%; opacity: .1; }
  .rec-strip { position: absolute; left: 0; top: 0; width: 100%; height: 7px; }
  .rec-col { background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.14); border-left-width: 5px; border-radius: 8px; padding: 18px 22px; }
  .rec-col-title { font-size: 11px; font-weight: 700; letter-spacing: .8px; margin-bottom: 16px; }
  .rec-list { list-style: none; display: flex; flex-direction: column; gap: 12px; }
  .rec-list li { font-size: 12px; color: ${WHITE_90}; line-height: 1.3; padding-left: 16px; position: relative; }
  .rec-list li::before { content: '•'; position: absolute; left: 0; color: ${YELLOW}; }
  .rec-list-arrow li::before { content: '→'; color: ${GREEN_L}; }

  /* ── causas identificadas ── */
  .causa-row { display: flex; gap: .36in; }
  /* padding-top 73px (era 60px) — o círculo do ícone ficava "sobreposto" à
     faixa colorida (metade dentro dela); agora fica todo abaixo, só com um
     respiro de 5px (fix 2026-09-28, pedido do usuário) */
  .causa-card { position: relative; flex: 1; background: ${SURFACE}; border: 1.5px solid var(--cc); border-radius: 12px; overflow: hidden; padding-top: 73px; text-align: center; }
  .causa-head { position: absolute; left: 0; top: 0; width: 100%; height: 68px; background: var(--cc); color: ${SURFACE}; font-size: 18px; font-weight: 700; display: flex; align-items: center; justify-content: center; }
  /* padding 13px (era 10px) — o ícone ficava quase encostando na borda do
     círculo, "sobreposto" a ela (fix 2026-09-28, pedido do usuário) */
  .causa-ico { width: 46px; height: 46px; margin: 0 auto; border-radius: 50%; background: ${SURFACE}; border: 1.5px solid var(--cc); display: flex; align-items: center; justify-content: center; padding: 13px; color: var(--cc); }
  .causa-ico svg { width: 100%; height: 100%; display: block; }
  .causa-sub { font-size: 8.5px; color: ${MUTED}; margin-top: 10px; padding: 0 14px; line-height: 1.2; }
  .causa-items { margin-top: 14px; padding: 0 18px; display: flex; flex-direction: column; gap: 10px; }
  .causa-item { font-size: 9px; color: ${INK}; text-align: left; display: flex; align-items: center; gap: 8px; }
  .causa-item span { width: 8px; height: 8px; border-radius: 2px; background: var(--cc); flex-shrink: 0; }
  .outras-box { position: relative; background: ${YELLOW_BG}; border: 1px solid #EFC76A; border-left: 6px solid ${C_YELLOW}; border-radius: 12px; padding: 18px 24px; }
  .outras-plus { position: absolute; left: 24px; top: 18px; width: 34px; height: 34px; border-radius: 50%; background: ${C_YELLOW}; color: ${SURFACE}; font-size: 20px; font-weight: 700; display: flex; align-items: center; justify-content: center; }
  .outras-title { margin-left: 62px; font-size: 13px; font-weight: 700; color: ${INK}; }
  .outras-sub { margin-left: 62px; font-size: 9px; color: ${MUTED}; margin-top: 4px; }
  .outras-chips { margin-top: 20px; display: flex; flex-wrap: wrap; gap: 10px; }
  .chip { display: inline-flex; align-items: center; gap: 6px; font-size: 8.5px; font-weight: 700; padding: 6px 12px; border-radius: 20px; border: 1px solid; }
  .chip i { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }

  /* ── estratégia ── */
  .estr-list { display: flex; flex-direction: column; gap: .1in; }
  .estr-card { position: relative; background: ${SURFACE}; border: 1px solid ${LINE}; border-left-width: 5px; border-radius: 8px; padding: 8px 16px 8px 62px; height: .66in; }
  .estr-badge { position: absolute; left: 20px; top: 50%; transform: translateY(-50%); width: 30px; height: 30px; border-radius: 8px; color: ${SURFACE}; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 700; }
  .estr-title { font-size: 11.5px; font-weight: 700; color: ${INK}; }
  .estr-desc { font-size: 8.6px; color: ${MUTED}; margin-top: 3px; line-height: 1.15; }

  /* ── fontes (panorama) ── */
  .fontes-row { display: flex; align-items: center; height: 32px; border-radius: 2px; }
  .fontes-nome { width: 3.0in; padding-left: 14px; font-size: 10px; font-weight: 700; color: ${INK}; }
  .fontes-desc { font-size: 10px; color: ${MUTED}; }

  /* ── CAPA ── */
  .slide-capa { color: ${WHITE}; }
  .capa-glow { position: absolute; left: -180px; top: 480px; width: 400px; height: 400px; border-radius: 50%; background: ${GREEN}; opacity: .08; }
  .capa-ring { position: absolute; border-radius: 50%; border: 1px solid rgba(255,255,255,.12); }
  .capa-ring-1 { right: -80px; top: -160px; width: 440px; height: 440px; }
  .capa-ring-2 { left: -140px; top: 420px; width: 320px; height: 320px; background: rgba(240,169,46,.08); border: none; }
  .capa-top { position: absolute; left: ${MX}px; right: ${MX}px; top: 48px; display: flex; justify-content: space-between; align-items: flex-start; }
  .capa-logo { height: 58px; width: auto; }
  .capa-seal { width: 240px; padding: 8px 0; background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.2); border-radius: 6px; text-align: center; }
  .capa-seal-top { font-size: 9.5px; font-weight: 700; letter-spacing: 1px; color: ${WHITE_90}; }
  .capa-seal-sub { font-size: 8.5px; color: ${WHITE_55}; margin-top: 3px; }
  .capa-eyebrow { position: absolute; left: ${MX}px; top: 280px; font-size: 11px; font-weight: 700; letter-spacing: 3px; color: ${YELLOW}; display: flex; align-items: center; gap: 12px; }
  .capa-eyebrow-tick { width: 20px; height: 3px; border-radius: 2px; background: ${GREEN}; display: inline-block; }
  .capa-h2 { position: absolute; left: ${MX}px; top: 301px; font-size: 20px; color: ${WHITE_78}; }
  .capa-h1 { position: absolute; left: ${MX - 3}px; top: 336px; font-size: 48px; font-weight: 700; color: ${YELLOW}; letter-spacing: -1.1px; }
  .capa-lead { position: absolute; left: ${MX}px; top: 453px; width: 740px; font-size: 13px; font-style: italic; color: ${WHITE_78}; line-height: 1.4; }
  .capa-meta { position: absolute; left: ${MX}px; top: 528px; width: 787px; height: 96px; background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.16); border-radius: 8px; display: flex; }
  .capa-meta-item { flex: 1; padding: 16px 0 0 20px; position: relative; }
  .capa-meta-label { font-size: 7.5px; font-weight: 700; letter-spacing: 1.4px; color: ${WHITE_55}; }
  .capa-meta-value { font-size: 13px; font-weight: 700; color: ${SURFACE}; margin-top: 6px; }
  .capa-bottom { position: absolute; left: ${MX}px; right: ${MX}px; top: 651px; display: flex; justify-content: space-between; align-items: center; }
  .capa-brand { font-size: 13px; font-weight: 700; color: ${WHITE_70}; }
  .capa-chip { background: ${GREEN}; color: ${SURFACE}; font-size: 9.5px; font-weight: 700; padding: 8px 16px; border-radius: 8px; }
  .capa-strip { position: absolute; left: 0; bottom: 0; width: 100%; height: 8px; }

  @media print {
    body { background: ${SURFACE}; }
    .slide { margin: 0; border-radius: 0; box-shadow: none; }
  }
`

/* ═══════════════════════════════════════════════════════════════════════════
   CAPA CLARA (variante PI) — espelha capaHtml()/THEME_PI_CSS de
   reportTemplate.ts/reportThemePi.ts (mesmo padrão já validado nos PDFs),
   adaptada pro canvas 1280×720. A variante Pactos (.capa-*, acima) não muda.
   ═══════════════════════════════════════════════════════════════════════════ */
const CAPA_PI_CSS = `
  .pcapa { position: relative; width: 100%; height: 100%; background: #fff; overflow: hidden; }
  .pcapa-glow { position: absolute; border-radius: 50%; filter: blur(60px); pointer-events: none; }
  .pcapa-glow-1 { width: 560px; height: 560px; top: -220px; right: -160px; background: ${YELLOW}; opacity: .10; }
  .pcapa-glow-2 { width: 420px; height: 420px; bottom: -180px; right: -80px; background: ${PINK}; opacity: .08; }
  .pcapa-glow-3 { width: 380px; height: 380px; bottom: -40px; left: -160px; background: ${GREEN}; opacity: .07; }
  .pcapa-watermark { position: absolute; top: 54%; left: 56%; transform: translate(-50%,-50%); width: 620px; height: auto; pointer-events: none; }
  /* abaixo do card de meta, alinhado à mesma coluna (x=MX) — não mais no
     corredor à esquerda (fix 2026-09-28, pedido do usuário: subir meta+lead
     pra perto do título abre esse espaço embaixo pro selo) */
  .pcapa-stamp { position: absolute; z-index: 1; left: ${MX}px; top: 573px; width: 64px; height: 64px; border-radius: 50%;
    border: 2.5px dashed ${GREEN}; display: flex; align-items: center; justify-content: center; text-align: center;
    transform: rotate(-13deg); opacity: .75; pointer-events: none; }
  .pcapa-stamp span { font-family: 'Bricolage Grotesque', sans-serif; font-size: 5px; font-weight: 800; letter-spacing: .2px;
    color: ${GREEN}; line-height: 1.35; text-transform: uppercase; padding: 0 4px; }
  .pcapa-top { position: absolute; left: ${MX}px; right: ${MX}px; top: 48px; z-index: 2; display: flex; justify-content: space-between; align-items: flex-start; }
  .pcapa-id { display: flex; align-items: center; gap: 14px; }
  .pcapa-id img { height: 28px; width: auto; display: block; }
  .pcapa-id .div { width: 1px; height: 32px; background: #e3e8ee; }
  .pcapa-id strong { display: block; font-family: 'Bricolage Grotesque', sans-serif; font-size: 12px; font-weight: 800; letter-spacing: .4px; color: ${NAVY}; }
  .pcapa-id span { color: ${MUTED}; font-size: 10px; }
  .pcapa-seal { text-align: right; border: 1px solid #e3e8ee; border-radius: 8px; padding: 8px 14px; background: #fbfbfc; }
  .pcapa-seal b { display: block; font-size: 9.5px; letter-spacing: 1px; color: ${NAVY}; text-transform: uppercase; font-weight: 800; }
  .pcapa-seal span { font-size: 9.5px; color: ${MUTED}; }
  .pcapa-eyebrow { position: absolute; left: ${MX}px; top: 280px; z-index: 2; display: flex; align-items: center; gap: 10px; }
  .pcapa-eyebrow-tick { width: 32px; height: 3px; background: ${YELLOW}; border-radius: 2px; }
  .pcapa-eyebrow span { color: ${ORANGE}; font-size: 10.5px; font-weight: 800; letter-spacing: 3px; text-transform: uppercase; }
  .pcapa-h2 { position: absolute; left: ${MX}px; top: 301px; z-index: 2; font-size: 18px; font-weight: 600; color: ${MUTED}; letter-spacing: .2px; }
  .pcapa-h1 { position: absolute; left: ${MX}px; top: 330px; z-index: 2; width: 720px; font-family: 'Bricolage Grotesque', sans-serif;
    font-weight: 800; font-size: 50px; letter-spacing: -1.3px; line-height: 1.03;
    background: linear-gradient(100deg, ${NAVY} 25%, ${PURPLE} 60%, ${PINK} 90%);
    -webkit-background-clip: text; background-clip: text; color: transparent; }
  .pcapa-lead { position: absolute; left: ${MX}px; top: 420px; z-index: 2; width: 620px; font-family: 'Fraunces', serif;
    font-size: 14px; font-style: italic; color: ${MUTED}; line-height: 1.45; }
  .pcapa-icon-hero { position: absolute; right: ${MX}px; top: 290px; z-index: 2; width: 150px; }
  .pcapa-icon-hero img { width: 100%; height: auto; display: block; filter: drop-shadow(0 14px 26px rgba(20,35,60,.16)); }
  .pcapa-meta { position: absolute; left: ${MX}px; top: 485px; z-index: 2; width: 620px; height: 76px; display: flex;
    background: #fff; border: 1px solid #e3e8ee; border-radius: 8px; }
  .pcapa-meta-item { flex: 1; padding: 13px 0 0 20px; position: relative; }
  .pcapa-meta-item:not(:last-child)::after { content: ''; position: absolute; right: 0; top: 13px; width: 1px; height: 50px; background: #e3e8ee; }
  .pcapa-meta-item::before { content: ''; position: absolute; left: 0; top: 14px; width: 3px; height: 14px; border-radius: 2px; background: ${GREEN}; }
  .pcapa-meta-item:nth-child(2)::before { background: ${PURPLE}; }
  .pcapa-meta-item:nth-child(3)::before { background: ${ORANGE}; }
  .pcapa-meta-label { font-size: 7.5px; font-weight: 700; letter-spacing: 1.4px; color: ${MUTED}; }
  .pcapa-meta-value { font-size: 13px; font-weight: 700; color: ${NAVY}; margin-top: 6px; font-family: 'Bricolage Grotesque', sans-serif; }
  .pcapa-bottom { position: absolute; left: ${MX}px; right: ${MX}px; top: 651px; z-index: 2; display: flex; justify-content: space-between; align-items: center; }
  .pcapa-brand { font-family: 'Bricolage Grotesque', sans-serif; font-size: 13px; font-weight: 800; color: ${NAVY}; }
  .pcapa-chip { display: inline-flex; align-items: center; gap: 7px; background: linear-gradient(135deg, ${PURPLE}, #7c3a8f);
    color: #fff; border-radius: 8px; padding: 7px 14px; font-size: 9.5px; font-weight: 700; }
  .pcapa-chip svg { width: 12px; height: 12px; flex-shrink: 0; opacity: .85; }
  .pcapa-strip { position: absolute; left: 0; bottom: 0; width: 100%; height: 8px; }

  /* topbar/seção/rodapé claros nos slides de CONTEÚDO (não a capa, que já
     tem seu próprio CSS acima) — variante PI, fix 2026-09-28 */
  .topbar-pi { background: linear-gradient(90deg, color-mix(in srgb, ${NAVY} 5%, #fff), color-mix(in srgb, ${PURPLE} 5%, #fff)); border-bottom: 1px solid #e3e8ee; }
  .topbar-brand-pi { display: flex; align-items: center; gap: 6px; font-size: 8px; font-weight: 800; letter-spacing: 1.2px; color: ${NAVY}; }
  .topbar-brand-pi img { width: 11px; height: auto; display: block; }
  .topbar-loc-pi { font-size: 8px; font-weight: 600; letter-spacing: .6px; color: ${MUTED}; }

  .sec-pi { background: color-mix(in srgb, var(--sec-ac) 4%, #fff); border-bottom: 1px solid #e3e8ee; }
  .sec-ghost-pi { position: absolute; left: 10px; top: 50%; transform: translateY(-50%); font-family: 'Bricolage Grotesque', sans-serif; font-size: 58px; font-weight: 800; line-height: 1; color: transparent; -webkit-text-stroke: 1.2px color-mix(in srgb, var(--sec-ac) 35%, #e3e8ee); pointer-events: none; user-select: none; }
  .sec-star-pi { position: absolute; right: 18px; top: 50%; transform: translateY(-50%); font-size: 50px; line-height: 1; color: transparent; -webkit-text-stroke: 1.2px color-mix(in srgb, var(--sec-ac) 35%, #e3e8ee); pointer-events: none; }
  .sec-pill-pi { position: relative; width: 30px; height: 30px; margin-left: 105px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; background: var(--sec-ac); box-shadow: 0 4px 10px rgba(20,35,60,.18); }
  .sec-title-pi { font-family: 'Bricolage Grotesque', sans-serif; font-size: 18px; font-weight: 800; color: ${NAVY}; letter-spacing: -.2px; }
  .sec-sub-pi { font-size: 10px; color: ${MUTED}; margin-top: 3px; }

  .footer-pi { background: #fff; border-top: 1px solid #e3e8ee; }
  .footer-brand-pi { font-family: 'Bricolage Grotesque', sans-serif; font-size: 9px; font-weight: 800; color: ${NAVY}; }
  .footer-right-pi { display: flex; align-items: center; gap: 10px; }
  .footer-url-pi { font-size: 8px; color: ${MUTED}; }
  .progress-row { display: flex; align-items: center; gap: 8px; }
  .progress-dots { display: flex; align-items: center; gap: 4px; }
  .progress-dots span { width: 4px; height: 4px; border-radius: 50%; background: #e3e8ee; display: inline-block; }
  .progress-dots span.active { width: 6px; height: 6px; background: ${GREEN}; }
  .plabel { font-family: 'Bricolage Grotesque', sans-serif; font-size: 8px; font-weight: 700; color: ${MUTED}; }
`

/* ═══════════════════════════════════════════════════════════════════════════
   SCRIPT DE EDIÇÃO — mesmos listeners ppi-edit/ppi-collect de
   presentationEducacaoHtml.ts (mesma convenção data-editable/data-apont/
   data-carta-bullet/data-carta-insight-titulo/data-carta-insight-texto)
   ═══════════════════════════════════════════════════════════════════════════ */
const EDIT_SCRIPT = `
  window.addEventListener('message', function (ev) {
    if (!ev.data) return
    if (ev.data.type === 'ppi-edit') {
      var on = !!ev.data.on
      document.body.classList.toggle('ppi-editing', on)
      var fields = document.querySelectorAll('[data-editable]')
      fields.forEach(function (el) { el.setAttribute('contenteditable', on ? 'true' : 'false') })
      if (on && fields[0]) fields[0].focus()
    }
    if (ev.data.type === 'ppi-collect') {
      var apontamentos = {}
      document.querySelectorAll('[data-apont]').forEach(function (el) {
        apontamentos[el.getAttribute('data-apont')] = el.innerText.trim()
      })
      var bullets = []
      document.querySelectorAll('[data-carta-bullet]').forEach(function (el) {
        bullets.push(el.innerText.replace(/^→\\s*/, '').trim())
      })
      var insights = []
      document.querySelectorAll('.insight-full').forEach(function (card) {
        var t = card.querySelector('[data-carta-insight-titulo]')
        var x = card.querySelector('[data-carta-insight-texto]')
        insights.push({ titulo: t ? t.innerText.trim() : '', texto: x ? x.innerText.trim() : '' })
      })
      var carta = { bullets: bullets, insights: insights }
      var target = ev.source || window.parent
      target.postMessage({ type: 'ppi-apontamentos', apontamentos: apontamentos, carta: carta }, '*')
    }
  })
`

/* ═══════════════════════════════════════════════════════════════════════════
   BUILD — mesma lógica de filtragem por tópicos/recomendações/implantação
   de buildPresentation() (presentationTemplate.ts)
   ═══════════════════════════════════════════════════════════════════════════ */
const ACCENT_TOPICO: Record<string, string> = {
  'demografia': C_PURPLE, 'mortalidade-materna': C_YELLOW, 'mortalidade-infantil': C_YELLOW,
  'nutricao': C_PURPLE, 'educacao': C_GREEN, 'cobertura-vacinal': C_TEAL,
}

export function buildSlidesHtml(
  data: ReportData, narrative: ReportNarrative,
  topicos?: string[], recomendacoes?: Recomendacoes, variant: 'pactos' | 'pi' = 'pactos',
): string {
  secOrdem = new Map()
  const filtrar = Array.isArray(topicos) && topicos.length > 0
  const want = (id: string) => !filtrar || topicos!.includes(id)
  const rec = (id: string): string => {
    const r = recomendacoes?.[id]
    return r ? slideRecomendacoes(data, r, ACCENT_TOPICO[id] ?? C_GOLD, variant) : ''
  }

  const slides: string[] = [slideCapa(data, variant), slidePanorama(data, narrative, variant)]

  if (data.implantacao && want('implantacao')) {
    const s1 = slideImplProfissionais(data, variant), s2 = slideImplUnidades(data, variant), s3 = slideImplSolicitacoes(data, variant)
    if (s1) slides.push(s1)
    if (s2) slides.push(s2)
    if (s3) slides.push(s3)
    slides.push(rec('implantacao'))
  }
  if (want('demografia')) {
    slides.push(slideCriancas(data, narrative, variant), slideGestantes(data, narrative, variant), rec('demografia'))
  }
  if (want('mortalidade-materna')) {
    slides.push(slideMaterna(data, variant))
    const cm = slideCausasMaternas(data, variant); if (cm) slides.push(cm)
    const om = slideObitosMaternos2026(data, variant); if (om) slides.push(om)
    slides.push(slideCausasIdentificadas(variant), slideEstrategia(variant), rec('mortalidade-materna'))
  }
  if (want('mortalidade-infantil')) {
    slides.push(slideInfantil(data, variant), slideObitosInfantis2026(data, variant), rec('mortalidade-infantil'))
  }
  if (want('nutricao')) slides.push(slideNutricao(data, narrative, variant), rec('nutricao'))
  if (want('educacao')) slides.push(slideEducacao(data, narrative, variant), rec('educacao'))
  if (want('cobertura-vacinal')) slides.push(slideVacinas(data, variant), rec('cobertura-vacinal'))

  slides.push(slideInsights(narrative, data, variant), slideCarta(narrative, data, variant))

  const html = slides.filter(Boolean).join('\n')
  const doc = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>Apresentação — ${esc(fmtLocPI(data))}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,700;12..96,800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Fraunces:ital,opsz,wght@1,9..144,400;1,9..144,500&display=swap" rel="stylesheet">
<style>${STYLE}${CAPA_PI_CSS}</style>
</head>
<body>
${variant === 'pi' ? `<svg width="0" height="0" style="position:absolute"><defs>${PPI_MAP_GRAPH_SYMBOL}</defs></svg>` : ''}
${html}
<script>${EDIT_SCRIPT}</script>
</body>
</html>`
  /* paginação (bolinhas + "02/08") do rodapé claro — PAGINA_MARK só existe
     nos rodapés da variante PI (footer() pactos não emite o marcador), então
     é sempre seguro chamar aqui incondicionalmente (no-op se não houver
     nenhum marcador, ver numerarPaginas em reportThemePi.ts) */
  return numerarPaginas(doc)
}

/* ═══════════════════════════════════════════════════════════════════════════
   PAINEL DO CEARÁ — preview HTML da apresentação (espelha buildCePresentation
   em presentationTemplate.ts: capa, panorama, nascidos, materna, infantil,
   vacinas, insights, carta). Reaproveita os componentes e o CSS do deck Geral;
   só a marca (topbar/rodapé/capa) e a assinatura da carta mudam.
   ═══════════════════════════════════════════════════════════════════════════ */
const CE_BRAND = 'Fortaleza Inclusiva'

const FI_BLUE = '#1887B6', FI_ORANGE = '#EA5F28', FI_TEAL = '#1EACB3', FI_YELLOW = '#F3AC22', FI_CORAL = '#DC4850'
const CE_CSS = `
  .cvA .ab{position:absolute}.cvA .D{font-family:'Bricolage Grotesque',sans-serif}
  .cvA .chip{display:flex;align-items:center;justify-content:center;border-radius:999px;color:#fff;font-size:13px;font-weight:700;letter-spacing:.5px}
  .cvA .eye{font-size:15px;font-weight:700;letter-spacing:3px}.cvA .dot{width:17px;height:17px;border-radius:50%}
  .ce-top{position:absolute;left:0;top:0;width:100%;height:46px;background:linear-gradient(102deg,#009889,#1EACB3 40%,#1887B6);display:flex;align-items:center;justify-content:space-between;padding:0 ${MX}px}
  .ce-top img{height:28px}.ce-top span{font-size:11px;font-weight:700;letter-spacing:.14em;color:rgba(255,255,255,.92)}
  .ce-sec{position:absolute;left:${MX}px;top:62px;display:flex;align-items:center;gap:16px}
  .ce-pill{width:54px;height:54px;border-radius:50%;background:var(--ac);color:#fff;display:grid;place-items:center;font:800 20px 'Bricolage Grotesque',sans-serif;flex:none}
  .ce-kick{font-size:11px;font-weight:800;letter-spacing:.18em;color:var(--ac)}.ce-title{font:800 27px/1.05 'Bricolage Grotesque',sans-serif;letter-spacing:-.6px;color:${INK};margin-top:3px}.ce-sub{font-size:11.5px;color:${MUTED};margin-top:4px}
  .ce-sub::after{content:'';display:block;width:70px;height:5px;border-radius:3px;background:linear-gradient(90deg,#F3AC22,#EA5F28);margin-top:7px}
  .ce-foot{position:absolute;left:${MX}px;bottom:18px;font-size:9px;font-weight:700;letter-spacing:.14em;color:${MUTED};text-transform:uppercase}
  .ce-strip{position:absolute;left:0;bottom:0;width:100%;height:7px;display:flex}.ce-strip i{flex:1}.ce-strip i:nth-child(1){background:#1887B6}.ce-strip i:nth-child(2){background:#EA5F28}.ce-strip i:nth-child(3){background:#1EACB3}.ce-strip i:nth-child(4){background:#F3AC22}.ce-strip i:nth-child(5){background:#DC4850}
  /* Blocos de cor (mockups/ce-fi-elementos-2-blocos.html) */
  .slide{font-family:'Nunito','Plus Jakarta Sans',sans-serif}
  .ce-pill,.ce-title,.destaque-v,.stat-value,.comp-taxa,.vacina-pct,.carta-box-title,.insight-full-titulo,.chart-title,.carta-sig-av{font-family:'Baloo 2','Bricolage Grotesque',sans-serif}
  .destaque-card,.stat-card{overflow:hidden;border:0;border-radius:20px;background:var(--ac)}
  .destaque-card{padding:18px 22px 14px}.stat-card{padding:16px 22px 10px}
  .destaque-dot,.destaque-under,.stat-bar,.stat-under,.comp-tick,.comp-under,.vacina-foot{display:none}
  .destaque-k,.destaque-c,.stat-label,.stat-sub{color:rgba(255,255,255,.92)}
  .destaque-v{color:#fff;font-size:42px;font-weight:800;line-height:1;margin-top:6px}.stat-value{color:#fff;font-size:36px;font-weight:800;line-height:1.05;margin-top:4px}
  .destaque-card::after,.stat-card::after{content:'';position:absolute;right:-18px;bottom:-22px;width:90px;height:70px;border-radius:50% 50% 0 0;background:rgba(255,255,255,.18);transform:rotate(-12deg);pointer-events:none}
  .comp-row{background:transparent;border:0}
  .comp-card{height:auto;min-height:1.55in;padding:14px 10px 14px;background:#fff!important;border:0!important;border-bottom:8px solid currentColor!important;border-radius:20px;box-shadow:0 10px 24px rgba(20,35,60,.09)}
  .comp-card.comp-brasil{color:#94A3B8!important}.comp-card.comp-brasil .comp-taxa{color:#64748B}.comp-card.comp-municipio{color:#DC4850!important}
  .comp-local{margin-top:6px;color:#5D6B7E}.comp-taxa{font-size:46px;font-weight:800;line-height:1}
  .comp-tag{display:inline-block;margin-top:8px;font-size:11px;font-weight:800;color:#fff;padding:4px 12px;border-radius:999px}
  .chart-card{border:0;border-radius:20px;box-shadow:0 10px 24px rgba(20,35,60,.09)}.chart-card svg polyline{stroke-width:5}
  .vacina-card{border-radius:20px}
  .pi-table{border-top:0}.pi-table th{background:#fff;color:#5D6B7E;border-bottom:3px solid #EA5F28;font-size:9px}.pi-table td{font-weight:700}
  .insight-full{border-radius:20px}
  /* escala tipográfica do Ceará: rótulos/legendas >= 11px, texto corrido 12–13px */
  .ce-sub{font-size:13px}.ce-kick{font-size:12px}.ce-foot{font-size:10px}
  .destaque-k,.stat-label{font-size:12px}.destaque-c,.stat-sub{font-size:11.5px}
  .comp-local{font-size:12px}.comp-unidade{font-size:11.5px}.comp-tag{font-size:12px}
  .chart-title{font-size:13px}.vac-group-title{font-size:10px}
  .pi-table th{font-size:10.5px}.pi-table td{font-size:11.5px}
  .fontes-nome,.fontes-desc{font-size:11.5px}
  .insight-full-titulo{font-size:14px}.insight-full-texto{font-size:12px}.carta-bullet{font-size:13px}
  .carta-box-seg{background:#DC4850;border-radius:22px}.carta-seg-bar{display:none}.carta-bullet{color:#fff;font-weight:600}
`

export function buildCeSlidesHtml(d: CeReportData, n: ReportNarrative): string {
  secOrdem = new Map()
  const isEst = d.escopo === 'estadual'
  const mesCurto = d.mesAno.replace('/', '/').toUpperCase()
  const ch = () => `<div class="ce-top"><img src="/fi/fi-logo-branca.png" alt="${esc(CE_BRAND)}"/><span>${esc(d.local.toUpperCase())} · ${esc(mesCurto)}</span></div>`
  const ft = () => `<div class="ce-foot">${esc(CE_BRAND)}</div><div class="ce-strip"><i></i><i></i><i></i><i></i><i></i></div>`
  const secCe = (num: string, accent: string, kicker: string, title: string, sub: string) => `
    <div class="ce-sec" style="--ac:${accent}"><div class="ce-pill">${esc(/^\d+$/.test(num) ? num.padStart(2, '0') : '✦')}</div>
      <div><div class="ce-kick">${esc(kicker.toUpperCase())}</div><div class="ce-title">${esc(title)}</div><div class="ce-sub">${esc(sub)}</div></div></div>
`
  const slide = (body: string) => `<section class="slide" style="background:${PAPER}">${ch()}${body}${ft()}</section>`

  /* capa: direção A (Fortaleza Inclusiva) — mesma do mockup mockups/ce-fi-a-faixa-viva.html */
  const capa = `
  <section class="slide cvA" style="background:#FAF8F3">
  <div class="ab" style="left:0;top:0;width:1280px;height:156px;background:linear-gradient(102deg,#009889 0%,#1EACB3 40%,#1887B6 100%)"></div>
  <div class="ab" style="left:1027px;top:-139px;width:317px;height:317px;border-radius:50%;background:rgba(255,255,255,.12)"></div>
  <div class="ab" style="left:-416px;top:130px;width:2112px;height:154px;border-radius:50%;background:#FAF8F3"></div>
  <img class="ab" src="/fi/fi-logo-branca.png" style="left:72px;top:46px;height:62px">
  <div class="ab" style="right:60px;top:196px"><img src="/fi/fi-marca.png" alt="" style="width:440px;height:auto;display:block" /></div>
  <div class="ab" style="left:72px;top:291px;width:36px;height:3px;background:#EA5F28"></div>
  <div class="ab eye" style="left:122px;top:279px;color:#EA5F28">RELATÓRIO DA PRIMEIRA INFÂNCIA</div>
  <div class="ab D" style="left:69px;top:302px;font-size:74px;font-weight:800;letter-spacing:-1.5px;color:#EA5F28">${esc(d.local)}</div>
  <div class="ab" style="left:72px;top:410px;width:640px;font-size:17px;line-height:1.45;color:#5D6B7E">Análise de nascidos vivos, mortalidade materna e infantil e cobertura vacinal da primeira infância.</div>
  <div class="ab" style="left:72px;top:499px;width:700px;height:100px;border-radius:8px;background:rgba(255,255,255,.8);border:1px solid #E2E8EE;display:flex"><div style="flex:1;padding:16px 20px 0;border-right:1px solid #E8EEF3;"><div style="font-size:10px;font-weight:700;letter-spacing:1.8px;color:#9AA8B4">PERÍODO DE REFERÊNCIA</div><div style="margin-top:6px;font-size:17px;font-weight:700;color:#14233C">${esc(d.mesAno)}</div></div><div style="flex:1;padding:16px 20px 0;border-right:1px solid #E8EEF3;"><div style="font-size:10px;font-weight:700;letter-spacing:1.8px;color:#9AA8B4">MUNICÍPIO</div><div style="margin-top:6px;font-size:17px;font-weight:700;color:#14233C">${esc(d.local)}</div></div><div style="flex:1;padding:16px 20px 0;"><div style="font-size:10px;font-weight:700;letter-spacing:1.8px;color:#9AA8B4">FONTES</div><div style="margin-top:6px;font-size:17px;font-weight:700;color:#14233C">SIM · SINASC · RNDS</div></div></div>
  <div class="ab D" style="left:72px;top:632px;font-size:22px;font-weight:800;color:#1887B6">Fortaleza Inclusiva</div>
  <div class="ab" style="left:1086px;top:609px;display:flex;gap:13px"><span class="dot" style="background:#1EACB3"></span><span class="dot" style="background:#EA5F28"></span><span class="dot" style="background:#F3AC22"></span></div>
  <div class="ab chip" style="left:1021px;top:639px;width:187px;height:35px;background:#1887B6;font-size:12px">Gerado em ${esc(d.dataGeracao)}</div>
  <div class="ab" style="left:0;bottom:0;width:1280px;height:9px;display:flex"><i style="flex:20;background:#1887B6"></i><i style="flex:20;background:#EA5F28"></i><i style="flex:20;background:#1EACB3"></i><i style="flex:20;background:#F3AC22"></i><i style="flex:20;background:#DC4850"></i></div>
</section>`

  const leadFull = n.resumoExecutivo || `Este relatório consolida indicadores da primeira infância ${isEst ? 'do estado do Ceará' : `do município de ${d.local}`} — nascidos vivos, mortalidade materna e infantil e cobertura vacinal.`
  const lead = leadFull.length > 620 ? leadFull.slice(0, 617).replace(/\s+\S*$/, '') + '…' : leadFull
  const fontes: [string, string][] = [
    ['Nascidos vivos', 'Sistema de Informações sobre Nascidos Vivos — SINASC.'],
    ['Mortalidade materna e infantil', 'Sistema de Informação sobre Mortalidade — SIM (DATASUS / Ministério da Saúde).'],
    ['Cobertura vacinal', 'Rede Nacional de Dados em Saúde — RNDS.'],
  ]
  const panorama = slide(`
    ${secCe(secNum('panorama'), FI_YELLOW, 'Síntese', 'Panorama Geral', 'Leitura integrada dos indicadores e principais pontos de atenção')}
    <div class="abs" style="left:${MX}px; top:${IN(1.45)}px; width:${CW}px; height:${IN(1.3)}px; font-size:11px; color:${INK}; line-height:1.5">${esc(lead)}</div>
    <div class="abs panorama-cards" style="left:${MX}px; top:${IN(2.92)}px; width:${CW}px">
      ${destaqueCard('Nascidos vivos', fmt(d.nascTotalRecente), d.nascAnoRecente ? `registros · ${d.nascAnoRecente}` : '', FI_TEAL)}
      ${destaqueCard('Vacinas com cobertura ≥ 80%', String(d.vacAcima80), d.vacAno ? `de ${d.vacTotal} imunobiológicos · ${d.vacAno}` : `de ${d.vacTotal} imunobiológicos`, FI_BLUE)}
      ${destaqueCard('Mortalidade materna', dec(d.matMun), `óbitos / 100 mil NV${d.matAnoRecente ? ` · ${d.matAnoRecente}` : ''}`, FI_CORAL)}
      ${destaqueCard('Mortalidade infantil', dec(d.infMun), `óbitos / 1.000 NV${d.infAnoRecente ? ` · ${d.infAnoRecente}` : ''}`, FI_ORANGE)}
    </div>
    <div class="abs" style="left:${MX}px; top:${IN(4.55)}px; width:${CW}px; font-size:9px; font-weight:700; color:${MUTED}; letter-spacing:.4px">DE ONDE VÊM ESTES INDICADORES</div>
    <div class="abs" style="left:${MX}px; top:${IN(4.83)}px; width:${CW}px">${fontes.map(([f, dc], i) => `<div class="fontes-row" style="background:${i % 2 === 0 ? SURFACE : '#F0F5F8'}"><div class="fontes-nome">${esc(f)}</div><div class="fontes-desc">${esc(dc)}</div></div>`).join('')}</div>
    <div class="abs" style="left:${MX}px; top:${IN(6.05)}px; width:${CW}px; font-size:8px; font-style:italic; color:${MUTED}">Síntese gerada por inteligência artificial a partir dos dados consolidados. Os números são extraídos diretamente das bases oficiais; a análise textual destaca prioridades.</div>`)

  const cardW = 3.3, chartX = 0.75 + cardW + 0.45, chartW = PW / 96 - chartX - 0.75
  const varC = d.nascVariacao >= 0 ? FI_TEAL : FI_CORAL
  const nascidos = slide(`
    ${secCe(secNum('nascidos'), FI_TEAL, 'Natalidade', 'Nascidos Vivos', 'Evolução anual · Fonte: SINASC')}
    ${pos(0.75, 1.45, cardW, 1.2, statCard(`Nascidos vivos${d.nascAnoRecente ? ` (${d.nascAnoRecente})` : ''}`, fmt(d.nascTotalRecente), 'registros no período', FI_TEAL))}
    ${pos(0.75, 2.8, cardW, 1.2, statCard('Variação vs. ano anterior', `${d.nascVariacao >= 0 ? '+' : ''}${dec(d.nascVariacao)}%`, '', varC))}
    ${d.nascPorAno.length ? pos(chartX, 1.45, chartW, 2.8, lineChartCardHtml(`Evolução anual de nascidos vivos (${d.nascPorAno[0].ano}–${d.nascPorAno.at(-1)!.ano})`,
      d.nascPorAno.map(r => String(r.ano)), [{ name: 'Nascidos vivos', color: FI_TEAL, values: d.nascPorAno.map(r => r.total) }], fmt, chartBox(chartW, 2.8))) : ''}
    ${pos(0.75, 4.4, CW / 96, 0.6, fonteBox('Nascidos vivos — Sistema de Informações sobre Nascidos Vivos — SINASC.', GOLD))}`)

  const comps = (br: number | null, ce: number | null, mun: number | null, ano: number | null, unidade: string) => {
    void ce
    const lista: { l: string; v: number | null; e: 'brasil' | 'piaui' | 'municipio' }[] = [{ l: 'Brasil', v: br, e: 'brasil' }, { l: d.local, v: mun, e: 'municipio' }]
    /* etiqueta "▼ x% abaixo do Brasil" no card do município */
    const dif = br && mun != null ? Math.round(Math.abs(mun - br) / br * 100) : 0
    const tagMun = dif ? { texto: `${mun! < br! ? '▼' : '▲'} ${dif}% ${mun! < br! ? 'abaixo' : 'acima'} do Brasil`, cor: mun! < br! ? FI_TEAL : FI_CORAL } : undefined
    const cw = 4.5
    return `<div class="abs comp-row" style="left:${MX}px; top:${IN(1.47)}px; width:${CW}px; height:${IN(2.0)}px">${lista.map(c => `<div style="width:${IN(cw)}px">${compCard(c.l, dec(c.v), unidade, c.e, c.e === 'municipio' ? tagMun : undefined)}</div>`).join('')}</div>
      ${ano ? pos(0.75, 3.55, CW / 96, 0.3, fonteMini(`Dados referentes ao ano de ${ano} · Fonte: SIM/DATASUS (Ministério da Saúde).`, FI_CORAL)) : ''}`
  }
  const materna = slide(`
    ${secCe(secNum('materna'), FI_CORAL, 'Vigilância', 'Mortalidade Materna', `Comparativo Brasil × ${d.local} · taxa por 100 mil NV`)}
    ${comps(d.matBrasil, d.matCeara, d.matMun, d.matAnoRecente, 'óbitos / 100 mil NV')}
    ${pos((PW / 96 - 9.5) / 2, 3.93, 4.5, 1.18, statCard(`Óbitos maternos${d.matAnoRecente ? ` (${d.matAnoRecente})` : ''}`, fmt(d.matObitos), 'no período de referência', FI_ORANGE))}
    ${pos((PW / 96 - 9.5) / 2 + 5.0, 3.93, 4.5, 1.18, statCard('Variação', d.matTendLabel, '', d.matTendencia === 'down' ? FI_TEAL : d.matTendencia === 'up' ? FI_CORAL : YELLOW))}
    ${d.matPorAno.length ? pos(0.75, 5.23, CW / 96, 1.75, lineChartCardHtml(`Evolução histórica da taxa de mortalidade materna (${d.matPorAno[0].ano}–${d.matPorAno.at(-1)!.ano})`,
      d.matPorAno.map(r => String(r.ano)), [{ name: 'Taxa', color: FI_CORAL, values: d.matPorAno.map(r => r.taxa) }], dec, chartBox(CW / 96, 1.75))) : ''}`)

  const infantil = slide(`
    ${secCe(secNum('infantil'), FI_CORAL, 'Vigilância', 'Mortalidade Infantil', `Comparativo Brasil × ${d.local} · óbitos por grupo etário e causas evitáveis`)}
    ${comps(d.infBrasil, d.infCeara, d.infMun, d.infAnoRecente, 'óbitos / 1.000 NV')}
    ${d.infTable.length ? `<div class="abs" style="left:${MX}px; top:${IN(3.95)}px; width:${CW}px; font-size:11px; font-weight:700; color:${INK}">Óbitos por grupo etário e causas evitáveis${d.infAnoRecente ? ` (${d.infAnoRecente})` : ''}</div>
    ${pos(0.75, 4.3, CW / 96, 2.4, tabelaHtml(['Grupo etário', 'Óbitos totais', 'Causas evitáveis', '% evitáveis'], d.infTable.map(r => [r.grupo, fmt(r.obitos), fmt(r.evitaveis), pct(r.pctEvit)]), [30, 20, 25, 25], FI_CORAL))}` : ''}`)

  const cols = 4, availTop = 1.65, availBottom = 7.05
  const totalRows = d.vacinaGrupos.reduce((sum, g) => sum + Math.ceil(g.items.length / cols), 0)
  const fixedIn = d.vacinaGrupos.length * 26 / 96
  const cardH = Math.round(Math.max(0.5, Math.min(0.85, (availBottom - availTop - fixedIn) / Math.max(totalRows, 1) - 0.12)) * 96)
  const vacinas = slide(`
    ${secCe(secNum('vacinal'), FI_BLUE, 'Imunização', 'Cobertura Vacinal', `Cobertura por imunobiológico${d.vacAno ? ` · ${d.vacAno}` : ''} · Fonte: RNDS`)}
    <div class="abs" style="left:${MX}px; top:${IN(1.35)}px; width:${CW}px; font-size:8px; font-style:italic; color:${MUTED}">A cobertura vacinal é um índice e pode ultrapassar 100%. Cartões em verde indicam cobertura ≥ 80%.</div>
    <div class="abs vac-scroll" style="left:${MX}px; top:${IN(availTop)}px; width:${CW}px; height:${IN(availBottom - availTop)}px">${d.vacinaGrupos.map(g => `
      <div class="vac-group-title">${esc(g.titulo.toUpperCase())}</div>
      <div class="vac-grid">${g.items.map(v => vacinaCardHtml(v.label, v.pct, d.vacAno ?? '', cardH)).join('')}</div>`).join('')}</div>`)

  const insights = slide(`
    ${secCe(secNum('insights'), FI_ORANGE, 'Análise', 'Insights e Recomendações', 'Leitura analítica gerada por inteligência artificial')}
    <div class="abs insight-full-col" style="left:${MX}px; top:${IN(1.45)}px; width:${CW}px">${n.insights.slice(0, 3).map((ins, i) => insightCardFull(i + 1, ins.titulo, ins.texto)).join('')}</div>`)
  const carta = slide(`
    ${secCe(secNum('carta'), FI_ORANGE, 'Análise', 'Mensagem aos gestores', 'Reconhecimento e recomendações para gestores locais')}
    ${pos(0.75, 1.6, CW / 96, 2.65, cartaBoxSeg(n.cartaBullets, 'pactos', { sigla: 'FI', nome: CE_BRAND, cargo: 'Primeira Infância' }))}`)

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>Apresentação — ${esc(d.local)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,700;12..96,800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Baloo+2:wght@600;700;800&family=Nunito:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>${STYLE}${CAPA_PI_CSS}${CE_CSS}</style>
</head>
<body>
${[capa, panorama, nascidos, materna, infantil, vacinas, insights, carta].join('\n')}
</body>
</html>`
}
