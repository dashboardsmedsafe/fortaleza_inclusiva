'use client'

import { useEffect } from 'react'
import { realceRotuloMaior } from '@/lib/realceMaior'

/**
 * Realce automático dos gráficos de COLUNAS (barras verticais do Recharts) — montado UMA vez no layout, como o TabelaDestaque: lê o DOM, vale pra todas as telas.
 *  - trilho de fundo cinza claro atrás de cada coluna (altura total da área do gráfico);
 *  - em gráfico de 1 série só: a maior coluna ganha sombra e as demais ficam a 60% (grouped/stacked = sem destaque).
 * Barra horizontal (BarListChart, `data-barlist`) tem o mesmo tratamento próprio e é ignorada aqui. `data-no-fx` num ancestral desliga.
 */
const NS = 'http://www.w3.org/2000/svg'
const TRILHO = '#f1f5f9'

function realca(w: Element) {
  const svg = w.querySelector('svg.recharts-surface')
  svg?.querySelectorAll('[data-trilho]').forEach(e => e.remove())
  if (!svg || w.closest('[data-barlist],[data-no-fx]')) return
  const barras = Array.from(svg.querySelectorAll<SVGGElement>('.recharts-bar-rectangle'))
  if (barras.length < 2) return // (empilhada: 1 coluna por x, vários segmentos)
  const bb = barras.map(g => g.getBBox())
  const base = bb.map(b => b.y + b.height)
  // base de cada coluna = a borda de baixo do seu segmento mais baixo (empilhada: vários segmentos por x); todas as colunas têm que compartilhar a mesma base
  const porX = new Map<number, number>()
  bb.forEach((b, i) => porX.set(Math.round(b.x), Math.max(porX.get(Math.round(b.x)) ?? -Infinity, base[i])))
  const bases = [...porX.values()]
  if (porX.size < 2 || Math.max(...bases) - Math.min(...bases) > 1) return // não é coluna (barra horizontal ou base irregular)
  const baseTrilho = Math.max(...bases)
  // trilho: do topo da área do gráfico (clipPath do Recharts) até a base das colunas
  const clip = svg.querySelector('clipPath rect')
  const topo = clip ? Number(clip.getAttribute('y')) : NaN
  const camada = svg.querySelector('.recharts-bar')
  if (camada && Number.isFinite(topo)) {
    const vistos = new Set<string>()
    bb.forEach(b => {
      const k = `${Math.round(b.x)}:${Math.round(b.width)}`
      if (vistos.has(k) || b.width < 1) return
      vistos.add(k)
      const r = document.createElementNS(NS, 'rect')
      r.setAttribute('data-trilho', '')
      r.setAttribute('x', String(b.x)); r.setAttribute('width', String(b.width))
      r.setAttribute('y', String(topo)); r.setAttribute('height', String(Math.max(baseTrilho - topo, 0)))
      r.setAttribute('rx', '3'); r.setAttribute('fill', TRILHO)
      camada.parentNode!.insertBefore(r, camada)
    })
  }
  // maior coluna (só 1 série); durante a animação inicial tudo é ~0 → sem destaque até a re-execução final
  const unica = svg.querySelectorAll('.recharts-bar').length === 1
  const max = Math.max(...bb.map(b => b.height))
  barras.forEach((g, i) => {
    const lider = unica && max > 1 && bb[i].height >= max - 0.5
    g.style.opacity = unica && max > 1 && !lider ? '0.6' : ''
    g.style.filter = lider ? 'drop-shadow(0 1px 2px rgba(15,23,42,.28))' : ''
  })
  if (unica && max > 1) realceRotuloMaior(svg.querySelector('.recharts-label-list'), bb.findIndex(b => b.height >= max - 0.5))
}

export default function ColunasRealce() {
  useEffect(() => {
    let raf = 0
    const pend = new Set<Element>()
    const mo = new MutationObserver(muts => {
      for (const m of muts) {
        const t = m.target instanceof Element ? m.target : m.target.parentElement
        if ((m.target as Element).closest?.('[data-trilho]') || (m.addedNodes[0] as Element | undefined)?.hasAttribute?.('data-trilho')) continue
        const w = t?.closest('.recharts-wrapper')
        if (w) pend.add(w)
      }
      if (!pend.size || raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const lote = Array.from(pend); pend.clear()
        mo.disconnect()
        lote.forEach(realca)
        mo.observe(document.body, { childList: true, subtree: true })
        setTimeout(() => { mo.disconnect(); lote.forEach(w => w.isConnected && realca(w)); mo.observe(document.body, { childList: true, subtree: true }) }, 1700) // fim da animação do Recharts
      })
    })
    mo.observe(document.body, { childList: true, subtree: true })
    return () => { mo.disconnect(); cancelAnimationFrame(raf) }
  }, [])
  return null
}
