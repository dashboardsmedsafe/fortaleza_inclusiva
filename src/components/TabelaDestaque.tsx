'use client'

import { useEffect } from 'react'

/**
 * Realce visual automático das <table> (montado UMA vez no layout, como o ExportarTabelaXlsx — lê o DOM, então vale pra todas as tabelas sem mexer em cada tela):
 *  - barras de dados embutidas nas colunas numéricas (% = largura absoluta; contagem = proporção do maior da coluna);
 * `data-no-bars` num ancestral da tabela desliga as barras. O estilo estático (primeira coluna, cartão, faixa de topo) está em globals.css.
 */

const MAX_LINHAS = 3000 // tabela maior que isso fica sem barras (a Sondagem por unidade tem ~1.600 linhas); a leitura usa textContent (sem forçar layout), então é barato
const COLUNA_NAO_NUMERICA = /^(ano|anos|id|cód\.?|cod\.?|código|nº|n°|#|cpf|cnes|inep|ine|mês|mes|idade|série|serie|ordem)$/i
const COR = 'rgba(47,93,158,.018)' // barra na altura toda da célula, bem sutil (era .04; ajustado em 2026-11-11)

/** "1.234" / "23,5%" (pt-BR da tela) → número; senão null. */
function numero(t: string): { v: number; pct: boolean } | null {
  const s = t.replace(/\s+/g, ' ').replace(/\s*[▲▼⇅↑↓]+$/u, '').trim()
  if (!/^\d{1,3}(?:\.\d{3})+(?:,\d+)?\s?%?$|^\d+(?:,\d+)?\s?%?$/.test(s)) return null
  return { v: Number(s.replace('%', '').replace(/\./g, '').replace(',', '.')), pct: s.includes('%') }
}

/** Primeiro fundo opaco subindo a partir do elemento (thead/tr/contêiner); branco se não houver. */
function fundoOpaco(el: Element | null): string {
  for (; el; el = el.parentElement) {
    const c = getComputedStyle(el).backgroundColor
    const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/.exec(c)
    if (m && (m[4] === undefined || Number(m[4]) === 1)) return c
  }
  return '#fff'
}

const MASCARA = 16 // px: faixa opaca além da borda do bloco fixo, pra rolagem não aparecer entre ele e a borda da área de rolagem

/** Cabeçalho/rodapé fixos (sticky): células opacas, linha de baixo na própria célula e uma "máscara" opaca de MASCARA px na borda de fora
 *  (box-shadow sem blur) — em tabela dentro de card, as linhas apareciam rolando acima do cabeçalho e abaixo do rodapé. */
function solidarFixos(tb: HTMLTableElement) {
  const cab = tb.tHead
  if (cab) {
    const linhas = Array.from(cab.rows)
    const ultima = linhas[linhas.length - 1]
    const sticky = [cab, ultima, ultima?.cells[0]].some(e => e && getComputedStyle(e).position === 'sticky')
    if (sticky) {
      const fundo = fundoOpaco(cab)
      for (const tr of linhas) for (const th of Array.from(tr.cells) as HTMLElement[]) {
        if (!/rgba?\(\d+,\s*\d+,\s*\d+(,\s*1)?\)/.test(getComputedStyle(th).backgroundColor)) th.style.backgroundColor = fundo
        const sombras: string[] = []
        if (tr === ultima) sombras.push(th.hasAttribute('data-sorted') ? 'inset 0 -3px 0 0 #F97316' : 'inset 0 -1px 0 #D5DCE8')
        if (tr === linhas[0]) sombras.push(`0 -${MASCARA}px 0 0 ${fundo}`)
        th.style.boxShadow = sombras.join(', ')
      }
    }
  }
  const rod = tb.tFoot
  if (rod && getComputedStyle(rod).position === 'sticky') {
    const fundo = fundoOpaco(rod)
    for (const td of Array.from(rod.querySelectorAll<HTMLElement>('td,th'))) {
      td.style.backgroundColor = fundo
      td.style.boxShadow = `0 ${MASCARA}px 0 0 ${fundo}`
    }
  }
}

function realcar(tb: HTMLTableElement) {
  solidarFixos(tb)
  const corpo = tb.tBodies[0]
  if (!corpo) return
  // limpa o que a passada anterior pintou
  for (const td of Array.from(tb.querySelectorAll<HTMLElement>('td[data-bar]'))) {
    td.style.backgroundImage = ''; td.style.backgroundRepeat = ''; td.style.backgroundSize = ''; td.style.backgroundPosition = ''
    td.style.removeProperty('--w'); td.style.removeProperty('--bc')
    td.removeAttribute('data-bar')
  }
  for (const th of Array.from(tb.querySelectorAll<HTMLElement>('th[data-bar-th]'))) { th.style.removeProperty('text-align'); th.style.removeProperty('padding-right'); th.removeAttribute('data-bar-th') }
  const linhas = Array.from(corpo.rows).filter(r => !/^total/i.test(r.cells[0]?.textContent?.trim() ?? ''))
  if (linhas.length === 0) return

  const ths = tb.tHead ? Array.from(tb.tHead.rows[tb.tHead.rows.length - 1]?.cells ?? []) : []

  if (linhas.length > MAX_LINHAS || linhas.length < 3 || tb.closest('[data-no-bars]')) return
  const pacto = !!tb.closest('[data-tema="pacto"]') // no Pacto a barra é um traço ao lado do número (CSS em globals.css, td[data-bar]), a maior da coluna em azul-marinho
  const colunas = Math.max(...linhas.map(r => r.cells.length))
  for (let c = 1; c < colunas; c++) { // coluna 0 é o rótulo da linha
    const cel = linhas.map(r => r.cells[c]).filter((x): x is HTMLTableCellElement => !!x && x.colSpan === 1)
    const textos = cel.map(x => (x.textContent ?? '').trim()).filter(t => t && t !== '—' && t !== '-')
    if (textos.length < 3 || ths[c]?.innerText && COLUNA_NAO_NUMERICA.test(ths[c].innerText.replace(/[▲▼⇅]/g, '').trim())) continue
    const nums = cel.map(x => ({ x, n: numero(x.textContent ?? '') }))
    const validos = nums.filter(o => o.n)
    if (validos.length < textos.length * 0.8) continue
    const vals = validos.map(o => o.n!.v)
    const max = Math.max(...vals)
    if (max <= 0 || Math.min(...vals) === max || vals.every(v => Number.isInteger(v) && v >= 1900 && v <= 2100)) continue
    const pct = validos.every(o => o.n!.pct)
    if (pacto && ths[c]) { ths[c].style.setProperty('text-align', 'right', 'important'); ths[c].style.setProperty('padding-right', '76px', 'important'); ths[c].setAttribute('data-bar-th', '') } // título alinhado ao número (a célula reserva 76px à direita pro traço)
    for (const { x, n } of validos) {
      const w = Math.min(100, Math.max(0, pct ? n!.v : (n!.v / max) * 100))
      if (pacto) {
        x.style.setProperty('--w', String(w))
        if (n!.v === max) x.style.setProperty('--bc', '#14233C')
      } else {
        x.style.backgroundImage = `linear-gradient(${COR}, ${COR})`
        x.style.backgroundRepeat = 'no-repeat'
        x.style.backgroundSize = `${w}% 100%`
        x.style.backgroundPosition = 'left center'
      }
      x.setAttribute('data-bar', '')
    }
  }
}

export default function TabelaDestaque() {
  useEffect(() => {
    const pendentes = new Set<HTMLTableElement>()
    let agendado = 0
    const agenda = () => {
      cancelAnimationFrame(agendado)
      agendado = requestAnimationFrame(() => { const ts = Array.from(pendentes); pendentes.clear(); ts.forEach(realcar) })
    }
    const marca = (n: Node | null) => {
      const el = n instanceof Element ? n : n?.parentElement
      if (!el) return
      const pai = el.closest('table')
      if (pai) pendentes.add(pai)
      else el.querySelectorAll('table').forEach(t => pendentes.add(t))
    }
    document.querySelectorAll('table').forEach(t => pendentes.add(t))
    agenda()
    // só childList/characterData: as próprias marcações (style/data-*) não reentram no observer
    const obs = new MutationObserver(ms => {
      for (const m of ms) { marca(m.target); m.addedNodes.forEach(marca) }
      if (pendentes.size) agenda()
    })
    obs.observe(document.body, { childList: true, subtree: true, characterData: true })
    return () => { obs.disconnect(); cancelAnimationFrame(agendado) }
  }, [])
  return null
}
