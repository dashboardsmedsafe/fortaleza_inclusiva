'use client'

import { notifyErro } from '@/lib/notify'
import { useState, useEffect, useRef } from 'react'
import { X, Send, Share2 } from 'lucide-react'
import { savePost } from '@/lib/comunidade'

interface Props {
  cardTitle?: string
  cardEl?: HTMLElement | null
  userEmail: string | null
  userName?: string | null
  isAdmin: boolean
  onClose: () => void
}

function CardPreview({ cardEl }: { cardEl: HTMLElement }) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!containerRef.current) return
    const container = containerRef.current
    container.innerHTML = ''

    const clone = cardEl.cloneNode(true) as HTMLElement

    // Remove os botões internos do clone (CardFloatBtn, etc.)
    clone.querySelectorAll('button').forEach(b => b.remove())

    const rect = cardEl.getBoundingClientRect()
    const maxW = 380
    const scale = Math.min(maxW / rect.width, 180 / rect.height, 1)

    // Setar individualmente para não sobrescrever os inline styles originais (ex: background do card)
    clone.style.width = `${rect.width}px`
    clone.style.height = `${rect.height}px`
    clone.style.transform = `scale(${scale})`
    clone.style.transformOrigin = 'top left'
    clone.style.pointerEvents = 'none'
    clone.style.flexShrink = '0'

    const wrapper = document.createElement('div')
    wrapper.style.width = `${Math.round(rect.width * scale)}px`
    wrapper.style.height = `${Math.round(rect.height * scale)}px`
    wrapper.style.overflow = 'hidden'
    wrapper.style.borderRadius = '8px'
    wrapper.style.flexShrink = '0'
    wrapper.appendChild(clone)
    container.appendChild(wrapper)
  }, [cardEl])

  return <div ref={containerRef} />
}

export default function CompartilharModal({ cardTitle, cardEl, userEmail, userName, onClose }: Props) {
  const [texto, setTexto] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  // Captura o HTML do card uma vez ao montar (antes do card ser alterado pelo hover)
  const cardSnapshot = useRef<{ html: string; w: number; h: number } | null>(null)
  useEffect(() => {
    if (!cardEl) return
    const clone = cardEl.cloneNode(true) as HTMLElement
    clone.querySelectorAll('button').forEach(b => b.remove())
    const rect = cardEl.getBoundingClientRect()
    cardSnapshot.current = { html: clone.outerHTML, w: Math.round(rect.width), h: Math.round(rect.height) }
  }, [cardEl])

  async function handleShare() {
    if (!texto.trim()) return
    setSending(true)
    try {
      const snap = cardSnapshot.current
      await savePost(texto.trim(), 'compartilhamento', userEmail, userName, {
        cardTitle: cardTitle || undefined,
        cardHtml: snap?.html,
        cardW: snap?.w,
        cardH: snap?.h,
      })
      setSent(true)
      setTimeout(onClose, 1400)
    } catch {
      notifyErro('Erro ao compartilhar. Tente novamente.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.45)' }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white rounded-2xl shadow-elev-3 w-full flex flex-col" style={{ maxWidth: 460, maxHeight: '90vh' }}>
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-border shrink-0">
          <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: 'rgba(45,190,122,0.12)' }}>
            <Share2 className="w-4 h-4" style={{ color: '#2DBE7A' }} />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-slate-800">Compartilhar na Comunidade</p>
            <p className="text-xs text-slate-400">Visível para todos os usuários do painel</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {sent ? (
          <div className="flex flex-col items-center gap-3 px-5 py-10 text-center">
            <div className="w-12 h-12 rounded-full flex items-center justify-center text-xl" style={{ background: 'rgba(45,190,122,0.12)' }}>✓</div>
            <p className="text-sm font-medium text-slate-700">Publicado na Comunidade!</p>
            <p className="text-xs text-slate-400">O post já aparece na aba Comunidade.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3 px-5 py-4 overflow-y-auto">
            {/* Preview do card — clone DOM escalado */}
            {cardEl && (
              <div>
                <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-2">Preview do card</p>
                <div
                  className="rounded-xl overflow-hidden border border-border bg-slate-50 flex items-center justify-center p-3"
                  style={{ minHeight: 100 }}
                >
                  <CardPreview cardEl={cardEl} />
                </div>
              </div>
            )}

            {/* Título quando não tem preview (fallback) */}
            {!cardEl && cardTitle && (
              <div className="flex items-center gap-2.5 bg-slate-50 border border-border rounded-lg px-3 py-2.5">
                <span className="text-base">📊</span>
                <div>
                  <p className="text-xs text-slate-400 uppercase tracking-wide font-medium">Card referenciado</p>
                  <p className="text-sm font-semibold text-slate-700">{cardTitle}</p>
                </div>
              </div>
            )}

            {/* Mensagem */}
            <div>
              <label className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-1.5 block">
                O que você quer compartilhar? *
              </label>
              <textarea
                value={texto}
                onChange={e => setTexto(e.target.value)}
                placeholder="Compartilhe um insight, uma observação ou inicie uma discussão sobre este dado…"
                rows={4}
                className="w-full border border-border rounded-lg px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-green-400/30 focus:border-green-400/50 resize-none"
                autoFocus
              />
            </div>

            <p className="text-xs text-slate-400 -mt-1">
              Use @nome para mencionar colegas.
            </p>

            <div className="flex justify-end gap-2 pt-1">
              <button onClick={onClose} className="px-4 py-2 text-sm text-slate-500 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors">
                Cancelar
              </button>
              <button
                onClick={handleShare}
                disabled={!texto.trim() || sending}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                style={{ background: '#2DBE7A' }}
              >
                <Send className="w-3.5 h-3.5" />
                {sending ? 'Publicando…' : 'Publicar'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
