'use client'

import { useState, useEffect, useRef } from 'react'
import { X, Send, HelpCircle } from 'lucide-react'
import { saveDuvida } from '@/lib/duvidas'
import type { NavContext } from '@/lib/cardActionsContext'

function MiniPreview({ cardEl }: { cardEl: HTMLElement }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!ref.current) return
    ref.current.innerHTML = ''
    const clone = cardEl.cloneNode(true) as HTMLElement
    clone.querySelectorAll('button').forEach(b => b.remove())
    const rect = cardEl.getBoundingClientRect()
    const scale = Math.min(120 / rect.width, 72 / rect.height, 1)
    clone.style.width = `${rect.width}px`
    clone.style.height = `${rect.height}px`
    clone.style.transform = `scale(${scale})`
    clone.style.transformOrigin = 'top left'
    clone.style.pointerEvents = 'none'
    const wrap = document.createElement('div')
    wrap.style.width = `${Math.round(rect.width * scale)}px`
    wrap.style.height = `${Math.round(rect.height * scale)}px`
    wrap.style.overflow = 'hidden'
    wrap.style.borderRadius = '4px'
    wrap.style.flexShrink = '0'
    wrap.appendChild(clone)
    ref.current.appendChild(wrap)
  }, [cardEl])
  return <div ref={ref} />
}

interface Props {
  cardTitle?: string
  cardEl?: HTMLElement | null
  navContext?: NavContext
  userEmail: string | null
  userName?: string | null
  onClose: () => void
}

export default function DuvidaModal({ cardTitle, cardEl, navContext, userEmail, userName = null, onClose }: Props) {
  const [sobre, setSobre] = useState(cardTitle ?? '')
  const [texto, setTexto] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [erro, setErro] = useState(false)

  const htmlRef = useRef<string | undefined>(undefined)
  const sizeRef = useRef<{ w: number; h: number } | undefined>(undefined)
  useEffect(() => {
    if (!cardEl) return
    const clone = cardEl.cloneNode(true) as HTMLElement
    clone.querySelectorAll('button').forEach(b => b.remove())
    const rect = cardEl.getBoundingClientRect()
    htmlRef.current = clone.outerHTML
    sizeRef.current = { w: Math.round(rect.width), h: Math.round(rect.height) }
  }, [cardEl])

  async function handleSend() {
    if (!texto.trim()) return
    setSending(true); setErro(false)
    try {
      if (!userEmail) throw new Error('sem e-mail')
      await saveDuvida(texto.trim(), userEmail, userName, {
        cardTitle: sobre.trim() || undefined,
        cardHtml:  htmlRef.current,
        cardW:     sizeRef.current?.w,
        cardH:     sizeRef.current?.h,
        page:      navContext?.page,
        tab:       navContext?.tab,
        subtab:    navContext?.subtab,
      })
      setSent(true)
      setTimeout(onClose, 1400)
    } catch {
      setErro(true)
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.35)' }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-elev-3 w-full max-w-md flex flex-col" style={{ maxHeight: '90vh' }}>
        <div className="flex items-center gap-3 px-5 py-4 border-b border-border">
          <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: 'rgba(27,58,107,0.1)' }}>
            <HelpCircle className="w-4 h-4" style={{ color: '#1B3A6B' }} />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-slate-800">Tirar dúvida / Reportar inconsistência</p>
            <p className="text-xs text-slate-400">Enviado para revisão pelos administradores</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {sent ? (
          <div className="flex flex-col items-center gap-3 px-5 py-10 text-center">
            <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center text-xl">✓</div>
            <p className="text-sm font-medium text-slate-700">Dúvida enviada!</p>
            <p className="text-xs text-slate-400">Os administradores vão analisar em breve.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4 px-5 py-4">
            {cardEl && (
              <div className="flex items-center gap-3 bg-slate-50 border border-border rounded-xl px-3 py-2.5">
                <MiniPreview cardEl={cardEl} />
                <p className="text-xs font-semibold text-slate-600 truncate">{sobre || cardTitle}</p>
              </div>
            )}

            <div>
              <label className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-1.5 block">Sobre qual card / gráfico?</label>
              <input value={sobre} onChange={e => setSobre(e.target.value)} placeholder="Ex: Crianças Matriculadas, Taxa de Vacinação…" className="w-full border border-border rounded-lg px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-navy/20 focus:border-navy/40" />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-1.5 block">Dúvida ou inconsistência *</label>
              <textarea value={texto} onChange={e => setTexto(e.target.value)} placeholder="Descreva sua dúvida ou o que parece estar incorreto…" rows={4} className="w-full border border-border rounded-lg px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-navy/20 focus:border-navy/40 resize-none" />
            </div>

            {erro && <p className="text-xs font-semibold" style={{ color: '#DC2626' }}>Erro ao enviar. Tente novamente.</p>}
            <div className="flex justify-end gap-2 pt-1">
              <button onClick={onClose} className="px-4 py-2 text-sm text-slate-500 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors">Cancelar</button>
              <button onClick={handleSend} disabled={!texto.trim() || sending} className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg disabled:opacity-40" style={{ background: '#1B3A6B' }}>
                <Send className="w-3.5 h-3.5" />
                {sending ? 'Enviando…' : 'Enviar'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
