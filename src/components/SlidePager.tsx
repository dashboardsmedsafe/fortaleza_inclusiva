'use client'

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'

/* Preview de slides paginado (sem rolagem contínua) — compartilhado pelos
   modais de apresentação (RelatorioDashboard, EducacaoView,
   MortalidadeMaternaView). O iframe continua com todos os slides empilhados;
   aqui só se rola de slide em slide (roda do mouse / setas / PageUp-Down /
   linha do tempo), sempre com o slide centralizado no meio da área. */

export const SLIDE_W = 1280
const GUTTER = 24 // folga horizontal; a coluna da linha do tempo (pl-[210px]) já sai do contentRect

interface Slide { top: number; h: number; title: string }

export function useSlidePager(
  open: boolean,
  iframeRef: RefObject<HTMLIFrameElement | null>,
  wrapRef: RefObject<HTMLDivElement | null>,
) {
  const [box, setBox] = useState({ w: 0, h: 0 })
  const [contentH, setContentH] = useState(9 * 720) // estimativa até o iframe carregar
  const [slides, setSlides] = useState<Slide[]>([])
  const [idx, setIdx] = useState(0)
  const idxRef = useRef(0)
  const lockRef = useRef(0)

  const slideH = slides[0]?.h ?? 720
  const scale = box.w ? Math.max(0.2, Math.min((box.w - GUTTER) / SLIDE_W, (box.h - 40) / slideH, 1.4)) : 1
  const padY = Math.max(0, (box.h - slideH * scale) / 2)

  // go() é chamado de listeners registrados uma vez — lê o estado atual por ref.
  // Sincroniza num efeito (não no corpo do render): listeners só rodam depois do commit,
  // e este efeito é declarado antes do que re-centraliza, então roda primeiro.
  const live = useRef({ slides, scale, padY })
  useEffect(() => { live.current = { slides, scale, padY } })

  const place = useCallback((i: number, smooth: boolean) => {
    const { slides, scale, padY } = live.current
    const wrap = wrapRef.current
    const s = slides[i]
    if (!wrap || !s) return
    wrap.scrollTo({ top: Math.max(0, padY + (s.top + s.h / 2) * scale - wrap.clientHeight / 2), behavior: smooth ? 'smooth' : 'auto' })
  }, [wrapRef])

  const go = useCallback((i: number) => {
    const n = Math.max(0, Math.min(i, live.current.slides.length - 1))
    idxRef.current = n
    setIdx(n)
    place(n, true)
  }, [place])

  // re-centraliza (sem animar) quando o tamanho da área / dos slides muda
  useEffect(() => { place(idxRef.current, false) }, [scale, padY, slides, place])

  useEffect(() => {
    if (!open || !wrapRef.current) return
    const ro = new ResizeObserver(([entry]) => setBox({ w: entry.contentRect.width, h: entry.contentRect.height }))
    ro.observe(wrapRef.current)
    return () => ro.disconnect()
  }, [open, wrapRef])

  const onWheel = useCallback((e: WheelEvent) => {
    e.preventDefault()
    if (Math.abs(e.deltaY) < 8) return
    const now = Date.now()
    if (now - lockRef.current < 700) return // trackpad dispara dezenas de eventos por gesto
    lockRef.current = now
    go(idxRef.current + (e.deltaY > 0 ? 1 : -1))
  }, [go])

  const onKey = useCallback((e: KeyboardEvent) => {
    const t = e.target as HTMLElement | null
    if (t?.isContentEditable || t?.tagName === 'INPUT' || t?.tagName === 'TEXTAREA') return
    const next = ['ArrowDown', 'ArrowRight', 'PageDown'].includes(e.key) ? idxRef.current + 1
      : ['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key) ? idxRef.current - 1
      : e.key === 'Home' ? 0 : e.key === 'End' ? live.current.slides.length - 1 : null
    if (next === null) return
    e.preventDefault()
    go(next)
  }, [go])

  useEffect(() => {
    const wrap = wrapRef.current
    if (!open || !wrap) return
    wrap.addEventListener('wheel', onWheel, { passive: false })
    document.addEventListener('keydown', onKey)
    return () => { wrap.removeEventListener('wheel', onWheel); document.removeEventListener('keydown', onKey) }
  }, [open, wrapRef, onWheel, onKey])

  // o iframe engole roda/teclas — repassa pro mesmo handler (srcDoc é same-origin)
  const onIframeLoad = useCallback(() => {
    const doc = iframeRef.current?.contentDocument
    if (!doc) return
    setContentH(doc.documentElement.scrollHeight)
    setSlides(Array.from(doc.querySelectorAll<HTMLElement>('section.slide')).map((el, i) => ({
      top: el.getBoundingClientRect().top,
      h: el.offsetHeight,
      title: el.querySelector('.sec-title-pi, .sec-title, .ce-title')?.textContent?.trim() || (i === 0 ? 'Capa' : `Página ${i + 1}`),
    })))
    idxRef.current = 0
    setIdx(0)
    doc.addEventListener('wheel', onWheel, { passive: false })
    doc.addEventListener('keydown', onKey)
  }, [iframeRef, onWheel, onKey])

  return { scale, padY, contentH, slides, idx, go, onIframeLoad }
}

/* Índice de seções para preview de relatório A4 (páginas `.page` empilhadas, rolagem contínua no iframe).
   Cada seção = 1ª página cujo cabeçalho tem `.sec-tx h2` (+ a capa); continuação da mesma seção é ignorada.
   Use `onLoad` no iframe, `<SlideTimeline slides={secoes} idx={ativa} onGo={ir} />` sobreposto à esquerda e o iframe em largura total (página centralizada). */
export function useSecoesRelatorio(iframeRef: RefObject<HTMLIFrameElement | null>) {
  const els = useRef<HTMLElement[]>([])
  const [secoes, setSecoes] = useState<Slide[]>([])
  const [ativa, setAtiva] = useState(0)
  const onLoad = useCallback(() => {
    const doc = iframeRef.current?.contentDocument, win = iframeRef.current?.contentWindow
    if (!doc || !win) return
    const pgs: HTMLElement[] = [], titles: string[] = []
    doc.querySelectorAll<HTMLElement>('.page').forEach((p, i) => {
      const t = p.querySelector('.sec-tx h2')?.textContent?.trim() || (i === 0 ? 'Capa' : '')
      if (t && t !== titles[titles.length - 1]) { pgs.push(p); titles.push(t) }
    })
    els.current = pgs
    setSecoes(titles.map(title => ({ top: 0, h: 0, title })))
    setAtiva(0)
    win.addEventListener('scroll', () => {
      let a = 0
      pgs.forEach((el, i) => { if (el.getBoundingClientRect().top <= 80) a = i })
      setAtiva(a)
    }, { passive: true })
  }, [iframeRef])
  const ir = useCallback((i: number) => els.current[i]?.scrollIntoView({ behavior: 'smooth', block: 'start' }), [])
  return { secoes, ativa, ir, onLoad }
}

/* Linha vertical à direita com uma bolinha + nome por slide; clique salta pro slide. */
export function SlideTimeline({ slides, idx, onGo, semRotulos = false, cores }: { slides: Slide[]; idx: number; onGo: (i: number) => void; semRotulos?: boolean; cores?: string[] }) {
  if (slides.length < 2) return null
  return (
    <div className="absolute left-5 top-1/2 -translate-y-1/2 flex flex-col justify-between" style={{ height: '70%' }}>
      <div className="absolute top-2 bottom-2 left-[5px] w-px bg-slate-400/50" />
      {slides.map((s, i) => (
        <button
          key={i}
          onClick={() => onGo(i)}
          title={s.title}
          className="relative flex items-center gap-3 text-left"
        >
          <span
            className="shrink-0 rounded-full transition-all"
            style={{
              width: i === idx ? 12 : 10, height: i === idx ? 12 : 10,
              marginLeft: i === idx ? -1 : 0,
              background: cores?.[i] ? (i === idx ? cores[i] : cores[i] + '66') : (i === idx ? '#EA580C' : '#cbd5e1'), // cores = cor do badge de cada slide (hex #RRGGBB); inativas a 40%
              border: '2px solid #d7dbe2',
            }}
          />
          {!semRotulos && (
            <span
              className="whitespace-nowrap overflow-hidden text-ellipsis transition-colors"
              style={{ fontSize: 12, fontWeight: 700, maxWidth: 170, color: i === idx ? '#1B3A6B' : '#64748b' }}
            >
              {s.title}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}

/* Tampa as faixas acima/abaixo do slide atual (cor do fundo da área) pra nunca aparecer borda do slide vizinho,
   em tela cheia ou não — padY = folga vertical que sobra em volta do slide. Vai antes da SlideTimeline. */
export function SlideMask({ padY, cor = '#d7dbe2' }: { padY: number; cor?: string }) {
  if (padY <= 0) return null
  return (
    <>
      <div className="absolute inset-x-0 top-0 pointer-events-none" style={{ height: padY, background: cor }} />
      <div className="absolute inset-x-0 bottom-0 pointer-events-none" style={{ height: padY, background: cor }} />
    </>
  )
}
