'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { HelpCircle } from 'lucide-react'

interface Props {
  /** Texto explicativo do card (o que mede, como é calculado). */
  texto: string
  /** 'dark' = card colorido (ícone branco); 'light' = card branco. */
  tone?: 'dark' | 'light'
  /** Dentro de um bloco de texto (não colado no canto do card): o botão ocupa seu lugar no fluxo. */
  inline?: boolean
  /** Título do balão (padrão: "Nota explicativa"). */
  titulo?: string
  /** Largura do balão em px (padrão 280). */
  largura?: number
}

const W = 280

/** "?" no canto superior direito do card; o clique abre uma nota explicativa.
 * O balão é um portal em `fixed` porque os cards têm `overflow-hidden`. */
export default function CardNota({ texto, tone = 'light', inline = false, titulo = 'Nota explicativa', largura }: Props) {
  const w = largura ?? W
  const [pos, setPos] = useState<{ top?: number; bottom?: number; left: number; maxH: number } | null>(null)
  const btn = useRef<HTMLButtonElement>(null)
  const balao = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!pos) return
    const close = () => setPos(null)
    // clicar ou rolar DENTRO do balão não fecha (nota longa rola por dentro)
    const dentro = (t: EventTarget | null) => !!(t instanceof Node && balao.current?.contains(t))
    const onDown = (e: MouseEvent) => { if (!btn.current?.contains(e.target as Node) && !dentro(e.target)) close() }
    const onScroll = (e: Event) => { if (!dentro(e.target)) close() }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', close)
    }
  }, [pos])

  function toggle(e: React.MouseEvent) {
    e.stopPropagation()
    if (pos) return setPos(null)
    const r = btn.current!.getBoundingClientRect()
    // `inline` (botão dentro do texto): o balão abre para a direita a partir do botão; no canto do card: alinhado à direita do botão
    const left = Math.max(8, Math.min(inline ? r.left : r.right - w, window.innerWidth - w - 8))
    // abre do lado com mais folga (abaixo ou acima do botão) e rola por dentro se o texto não couber
    const abaixo = window.innerHeight - r.bottom - 14, acima = r.top - 14
    setPos(abaixo >= 240 || abaixo >= acima
      ? { top: r.bottom + 6, left, maxH: Math.max(120, abaixo) }
      : { bottom: window.innerHeight - r.top + 6, left, maxH: Math.max(120, acima) })
  }

  return (
    <>
      <button
        ref={btn}
        type="button"
        onClick={toggle}
        aria-label="Nota explicativa"
        title="Nota explicativa"
        className={inline
          ? 'w-5 h-5 rounded-full inline-flex items-center justify-center shrink-0 transition-opacity opacity-70 hover:opacity-100'
          : tone === 'dark'
          // KPI card colorido: mesmo "?" do KPI de cobertura (círculo 16px translúcido, "?" branco), na linha do título à direita
          ? 'absolute top-[5px] right-4 z-10 w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-extrabold leading-none transition-colors hover:!bg-white/30'
          : 'absolute top-1.5 right-1.5 z-10 w-5 h-5 rounded-full flex items-center justify-center transition-opacity opacity-70 hover:opacity-100'}
        style={tone === 'dark' ? { background: 'rgba(255,255,255,.2)', color: '#fff' } : { color: '#94A3B8' }}
      >
        {tone === 'dark' ? '?' : <HelpCircle className="w-4 h-4" />}
      </button>
      {pos && createPortal(
        <div
          ref={balao}
          className="fixed z-[1000] rounded-[6px] border border-border bg-white p-3 shadow-elev-2 text-left normal-case overflow-y-auto"
          style={{ top: pos.top, bottom: pos.bottom, left: pos.left, width: w, maxHeight: pos.maxH }}
        >
          <p className="font-bold text-slate-700 mb-1" style={{ fontSize: 11 }}>{titulo}</p>
          <p className="text-slate-600 leading-relaxed whitespace-pre-line" style={{ fontSize: 11 }}>{texto}</p>
        </div>,
        document.body,
      )}
    </>
  )
}
