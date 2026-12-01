'use client'

import { useEffect } from 'react'

/**
 * Tabela que rola na vertical nunca mostra uma linha cortada ao meio (montado UMA vez no layout, como o TabelaDestaque — lê o DOM, vale pra todas as tabelas).
 *  1) a área visível passa a caber um número INTEIRO de linhas: a altura da linha muda só um pouco (de −8% a +25%, via padding vertical das células — o conteúdo
 *     fica centralizado e badges/chips não são espremidos); se não houver número inteiro dentro dessa faixa, a altura fica como está;
 *  2) a rolagem para sempre alinhada numa linha (scroll-snap), já descontando o cabeçalho fixo.
 * Só ajusta a altura quando TODAS as linhas têm a mesma altura (tabela com linha expandida/quebra de texto = só snap). `data-no-fx` num ancestral desliga.
 */
const MIN = 0.92 // encolhe no máximo 8% (badges/chips não são espremidos)
const MAX = 1.25 // estica até 25% — é o lado seguro (só dá mais respiro); a faixa antiga (0,94–1,15) deixava casos como 3,7 linhas visíveis sem solução

const rola = (el: Element) => { const o = getComputedStyle(el).overflowY; return o === 'auto' || o === 'scroll' }

function scrollerDe(tb: HTMLTableElement, tbody: HTMLTableSectionElement): HTMLElement | null {
  if (rola(tbody)) return tbody
  for (let el = tb.parentElement; el && el !== document.body; el = el.parentElement) if (rola(el)) return el
  return null
}

const guarda = (c: HTMLElement) => { if (!c.hasAttribute('data-fx-pt')) { c.setAttribute('data-fx-pt', c.style.paddingTop); c.setAttribute('data-fx-pb', c.style.paddingBottom) } }
function limpa(rows: HTMLTableRowElement[]) {
  for (const r of rows) {
    // linha com `height` inline (ex.: <tr style={{ height: 28 }}>): o padding sozinho não muda a altura dela, então a altura da linha também é ajustada
    if (r.hasAttribute('data-fx-h')) { r.style.height = r.getAttribute('data-fx-h') ?? ''; r.removeAttribute('data-fx-h') }
  }
  for (const r of rows) for (const c of Array.from(r.cells) as HTMLElement[]) {
    if (!c.hasAttribute('data-fx-pt')) continue
    c.style.paddingTop = c.getAttribute('data-fx-pt') ?? ''; c.style.paddingBottom = c.getAttribute('data-fx-pb') ?? ''
    c.removeAttribute('data-fx-pt'); c.removeAttribute('data-fx-pb')
  }
}

function ajusta(tb: HTMLTableElement) {
  const tbody = tb.tBodies[0]
  if (!tbody || tb.closest('[data-no-fx]')) return
  const sc = scrollerDe(tb, tbody)
  if (!sc) return
  const rows = Array.from(tbody.rows)
  limpa(rows)
  sc.style.scrollSnapType = ''
  if (rows.length < 2 || sc.scrollHeight <= sc.clientHeight + 1) return

  // cabeçalho/rodapé fixos dentro do próprio scroller (tbody rolando = ficam de fora, offset 0)
  // medidas em subpixel e sem o scale() do AutoZoom (offsetHeight arredonda: 0,5px de erro × ~20 linhas = uma fresta de ~10px embaixo)
  const escala = tb.offsetWidth > 0 ? tb.getBoundingClientRect().width / tb.offsetWidth : 1
  const alt = (e: Element) => e.getBoundingClientRect().height / escala
  const fixo = (s: HTMLTableSectionElement | null) => (s && sc !== tbody && [s, s.rows[s.rows.length - 1]].some(e => e && getComputedStyle(e).position === 'sticky') ? alt(s) : 0)
  const topo = fixo(tb.tHead), base = fixo(tb.tFoot)

  // Só vale quando a rolagem é DA TABELA (tbody rolando, ou a tabela ocupa a maior parte do scroller). Tabela solta numa PÁGINA que rola
  // (outros cards em volta) não pode virar snap: a página inteira passava a "puxar" de linha em linha.
  if (!(sc === tbody || tb.offsetHeight >= sc.scrollHeight * 0.7)) return

  sc.style.scrollSnapType = 'y mandatory'
  sc.style.scrollPaddingTop = `${topo}px`
  rows.forEach(r => { r.style.scrollSnapAlign = 'start' })

  const hs = rows.map(r => r.offsetHeight).sort((a, b) => a - b)
  if (!hs[0] || hs[hs.length - 1] - hs[0] > 2) return // alturas diferentes: só o snap
  // altura média REAL da linha (subpixel): média das linhas medidas. NÃO dá pra usar a altura do tbody: quando o tbody é o próprio scroller (.tabela-fixa) ela é a área visível, não o conteúdo.
  const amostra = rows.slice(0, 200)
  const med = amostra.reduce((t, r) => t + alt(r), 0) / amostra.length
  const H = sc.clientHeight - topo - base
  const k0 = Math.floor(H / med)
  const cands = [k0, k0 + 1].filter(k => k >= 2).map(k => ({ k, r: H / k / med }))
  const melhorEm = (min: number, max: number) => cands.filter(c => c.r >= min && c.r <= max).sort((a, b) => Math.abs(a.r - 1) - Math.abs(b.r - 1))[0]
  // faixa normal primeiro; sem solução (área pequena, poucas linhas) abre a faixa — linha esticada/espremida é melhor que linha cortada ao meio
  const melhor = melhorEm(MIN, MAX) ?? melhorEm(0.8, 1.45)
  if (!melhor) return
  const delta = H / melhor.k - med
  if (Math.abs(H - melhor.k * med) < 0.5) return // desvio TOTAL < 0,5px (o desvio por linha é pequeno mas soma em todas as linhas visíveis)
  for (const r of rows) {
    const cels = Array.from(r.cells) as HTMLElement[]
    const base0 = cels.map(c => { const cs = getComputedStyle(c); return [parseFloat(cs.paddingTop) || 0, parseFloat(cs.paddingBottom) || 0] })
    cels.forEach((c, i) => { guarda(c); c.style.paddingTop = `${base0[i][0] + delta / 2}px`; c.style.paddingBottom = `${base0[i][1] + delta / 2}px` })
    if (r.style.height) { r.setAttribute('data-fx-h', r.style.height); r.style.height = `${med + delta}px` }
  }
}

export default function TabelaLinhasInteiras() {
  useEffect(() => {
    const tabelas = new Set<HTMLTableElement>() // todas as conhecidas
    const pend = new Set<HTMLTableElement>() // só as que mudaram (ou todas, no resize) — evita reler o layout de TODA tabela a cada mutação qualquer da página
    const ros = new Map<Element, ResizeObserver>()
    let raf = 0
    const agenda = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const lote = Array.from(pend); pend.clear()
        lote.forEach(t => {
          if (!t.isConnected) { tabelas.delete(t); return }
          ajusta(t)
          const sc = t.tBodies[0] ? scrollerDe(t, t.tBodies[0]) : null
          if (sc && !ros.has(sc)) { const ro = new ResizeObserver(() => { pend.add(t); agenda() }); ro.observe(sc); ros.set(sc, ro) }
        })
      })
    }
    const todas = () => { tabelas.forEach(t => pend.add(t)); agenda() }
    const marca = (n: Node) => {
      const el = n instanceof Element ? n : n.parentElement
      if (!el) return
      const achadas: HTMLTableElement[] = el.tagName === 'TABLE' ? [el as HTMLTableElement] : Array.from(el.querySelectorAll('table'))
      const pai = el.closest('table'); if (pai) achadas.push(pai)
      achadas.forEach(t => { tabelas.add(t); pend.add(t) })
    }
    marca(document.body)
    agenda()
    // só childList (linhas novas, ordenação): os estilos que este componente grava não reentram no observer
    const mo = new MutationObserver(ms => { ms.forEach(m => { marca(m.target); m.addedNodes.forEach(marca) }); if (pend.size) agenda() })
    mo.observe(document.body, { childList: true, subtree: true })
    window.addEventListener('resize', todas)
    // Fonte web chegando depois da tabela (tema Pacto: Nunito/Baloo por <link>) muda a altura da linha sem resize nem linha nova → refaz a conta.
    document.fonts?.addEventListener('loadingdone', todas)
    document.fonts?.ready.then(todas)
    // Troca de tema (`data-tema`) muda fonte/borda do cabeçalho sem mexer em filhos: o observer acima (só childList) não via.
    const mt = new MutationObserver(todas)
    mt.observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['data-tema'] })
    return () => { mt.disconnect(); document.fonts?.removeEventListener('loadingdone', todas); mo.disconnect(); ros.forEach(r => r.disconnect()); window.removeEventListener('resize', todas); cancelAnimationFrame(raf) }
  }, [])
  return null
}
