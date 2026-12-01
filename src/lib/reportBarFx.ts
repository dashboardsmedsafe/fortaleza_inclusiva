/**
 * Gráfico de barras horizontais no padrão do Panorama 2025-2026 da Assistência (pedido do usuário 2026-11-05, aplicado a todos os
 * relatórios em PDF e apresentações, modelos PPI e Pactos): nome à esquerda (sem quebrar) com linha pontilhada até a barra,
 * trilho fino, número em negrito e % esmaecido colados na ponta da barra.
 *
 * Uma fonte só: todo gerador de HTML (reportTemplate, reportEducacaoTemplate, reportAssistenciaTemplate, reportAdminPi, apresentações)
 * importa daqui — não reimplemente o markup/CSS por arquivo. Tamanhos ajustáveis por variável CSS no contêiner
 * (`--bfx-label`, `--bfx-end`, `--bfx-h`, `--bfx-font`, `--bfx-num`, `--bfx-pct`) para a apresentação (slide) escalar sem outro CSS.
 */

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const nf = new Intl.NumberFormat('pt-BR')
const fmtN = (n: number) => nf.format(n)
const fmtP = (p: number) => `${p.toFixed(1).replace('.', ',')}%`

/** Nomes cadastrados em CAIXA ALTA viram "Nome Próprio" (preposições em minúscula); sem abreviar. */
export const nomeProprio = (t: string) => {
  const letras = t.replace(/[^A-Za-zÀ-ÿ]/g, '')
  if (letras.length < 4 || t !== t.toUpperCase()) return t
  return t.toLowerCase().split(' ').map((p, i) => (i > 0 && ['de', 'da', 'do', 'dos', 'das', 'e'].includes(p) ? p : p.charAt(0).toUpperCase() + p.slice(1))).join(' ')
}

/** Largura (px) da coluna do nome para UMA lista, igual em todas as linhas: a do nome mais longo (≈5,6 px por caractere a 11 px, negrito),
 *  entre 262 e `max`. Acima de `max` o nome quebra em 2 linhas (ver `bfxLinhaPx`) em vez de cortar. Passe o resultado em `labelPx`. */
export const bfxLabelPx = (labels: string[], max = 330) =>
  Math.min(max, Math.max(262, Math.ceil(Math.max(0, ...labels.map(l => nomeProprio(l).length)) * 5.6) + 12))

/** Altura (px) de uma linha na paginação: 27, ou 41 se o nome não cabe na coluna e quebra em 2 linhas. */
export const bfxLinhaPx = (label: string, labelPx = 262) => (nomeProprio(label).length * 5.6 + 12 > labelPx ? 41 : 27)

export interface BarFxRow {
  label: string
  /** número absoluto (negrito); sem ele, o % vira o destaque */
  value?: number
  pct?: number
  /** largura da barra, 0–100 (o chamador decide: % direto ou relativo ao maior) */
  width: number
  /** cor CSS (inline) ou, se só houver classe de tema (c-navy…), passe em `cls` */
  color?: string
  cls?: string
  /** largura da coluna do nome (ver `bfxLabelPx`); o padrão é 262 */
  labelPx?: number
}

export const barRowFx = (r: BarFxRow) => {
  const largura = Math.max(0, Math.min(100, r.width))
  const fim = r.value !== undefined
    ? `<b>${fmtN(r.value)}</b>${r.pct !== undefined ? `<em>${fmtP(r.pct)}</em>` : ''}`
    : `<b>${r.pct !== undefined ? fmtP(r.pct) : ''}</b>`
  return `<div class="bar-row fxb"${r.labelPx ? ` style="--bfx-label:${r.labelPx}px"` : ''}>
      <div class="bar-label"><span>${esc(nomeProprio(r.label))}</span><i class="dots"></i></div>
      <div class="bar-track"><div class="bar-fill${r.cls ? ` ${r.cls}` : ''}" style="width:${largura}%${r.color ? `;background:${r.color}` : ''}"></div><span class="bar-end" style="left:calc(${largura}% + 9px)">${fim}</span></div>
    </div>`
}

export const BAR_FX_CSS = `
  /* Gráfico de barras no padrão do Panorama (reportBarFx.ts): nome à esquerda com linha pontilhada até a barra, trilho fino, valor e % na ponta */
  .bar-row.fxb { gap:0; margin-bottom:8px; }
  .bar-row.fxb .bar-label { width:var(--bfx-label,262px); display:flex; align-items:center; gap:7px; text-align:left; font-size:var(--bfx-font,11px); font-weight:600; color:var(--ink); white-space:nowrap; }
  .bar-row.fxb .bar-label span { flex:0 1 auto; min-width:0; white-space:normal; line-height:1.25; } /* só quebra quando não cabe na coluna */
  .bar-row.fxb .bar-label .dots { flex:1; min-width:8px; height:0; border-bottom:1.5px dotted #bcc6d3; margin-top:3px; }
  .bar-row.fxb .bar-track { position:relative; overflow:visible; height:var(--bfx-h,10px); border-radius:8px; background:#eeeae1; box-shadow:none; margin-right:var(--bfx-end,98px); }
  .bar-row.fxb .bar-fill { border-radius:8px; box-shadow:none; }
  .bar-row.fxb .bar-end { position:absolute; top:50%; transform:translateY(-50%); display:flex; align-items:baseline; gap:6px; white-space:nowrap; }
  .bar-row.fxb .bar-end b { font-family:'Bricolage Grotesque',sans-serif; font-size:var(--bfx-num,13px); font-weight:800; color:var(--ink); }
  .bar-row.fxb .bar-end em { font-style:normal; font-size:var(--bfx-pct,10.5px); font-weight:600; color:var(--muted); }
`

/** Variante com texto livre na ponta da barra (ex.: razão "12,3"); sem número nem %. */
export const barRowFxTxt = (r: BarFxRow, txt: string) => barRowFx(r).replace('<b></b>', `<b>${esc(txt)}</b>`)

/** CSS-base para slides (as classes .bar-row/.bar-track/.bar-fill não existem no tema das apresentações); use junto com BAR_FX_CSS. */
export const BAR_FX_SLIDE_CSS = `
  .bar-row.fxb { display:flex; align-items:center; --ink:#14233C; --muted:#5D6B7E; }
  .bar-row.fxb .bar-track { flex:1; }
  .bar-row.fxb .bar-fill { height:100%; min-width:3px; }
`

export interface BarSvgFxOpts {
  W: number; H: number; top: number; bot: number
  labelW: number; valW: number; fs: number
  color: string; ink: string; muted: string; track: string
  fmtVal: (n: number) => string
  max?: number
}

/** Mesmo visual do Panorama em SVG (dentro de um <svg viewBox="0 0 W H">): rótulo à esquerda + pontilhado, trilho fino, número em negrito na ponta da barra. */
export const hBarSvgFx = (rows: { label: string; value: number }[], o: BarSvgFxOpts) => {
  const n = rows.length || 1
  const rowH = (o.bot - o.top) / n
  const barX = 12 + o.labelW
  const barMax = Math.max(o.W - 24 - o.labelW - o.valW, 40)
  const barH = Math.max(4, Math.min(rowH * 0.22, 10))
  const max = o.max ?? Math.max(...rows.map(r => r.value), 1)
  let out = ''
  rows.forEach((r, i) => {
    const cy = o.top + i * rowH + rowH / 2
    const bw = Math.max((r.value / max) * barMax, 3)
    const lab = nomeProprio(r.label)
    const tw = Math.min(lab.length * o.fs * 0.56, o.labelW - 14) // largura estimada do texto
    out += `<text x="12" y="${cy}" dominant-baseline="middle" font-size="${o.fs}" font-weight="600" fill="${o.ink}">${esc(lab)}</text>`
    out += `<line x1="${12 + tw + 6}" y1="${cy + o.fs * 0.2}" x2="${barX - 6}" y2="${cy + o.fs * 0.2}" stroke="#bcc6d3" stroke-width="1.5" stroke-dasharray="1.5 3" stroke-linecap="round"/>`
    out += `<rect x="${barX}" y="${cy - barH / 2}" width="${barMax}" height="${barH}" rx="${barH / 2}" fill="${o.track}"/>`
    out += `<rect x="${barX}" y="${cy - barH / 2}" width="${bw}" height="${barH}" rx="${barH / 2}" fill="${o.color}"/>`
    out += `<text x="${barX + bw + 8}" y="${cy}" dominant-baseline="middle" font-size="${o.fs}" font-weight="800" fill="${o.ink}">${esc(o.fmtVal(r.value))}</text>`
  })
  return out
}
