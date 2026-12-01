'use client'

import { useEffect, useRef, useState } from 'react'
import { Download, FileText, X } from 'lucide-react'
import { authFetch } from '@/lib/authFetch'
import { notifyErro } from '@/lib/notify'
import { nomeArquivoRelatorio } from '@/lib/nomeArquivo'
import { useSlidePager, SlideTimeline, SlideMask, SLIDE_W } from '@/components/SlidePager'
import CarregandoFI from './CarregandoFI'

/* Preview da apresentação do painel Fortaleza Inclusiva — mesmo desenho do ApresentacaoPIModal (RelatorioDashboard): iframe 16:9 escalado, linha do
   tempo de slides, baixar PDF (/api/export-pdf) e baixar PPTX (GET /api/ce-gerar-relatorio?formato=pptx). Sem edição de apontamentos:
   o texto vem da narrativa já gerada. */
interface Props {
  open: boolean
  loading: boolean
  html: string | null
  error: string | null
  /** query (?cidade=…) usada pra gerar o preview; reaproveitada no download do .pptx pra manter o mesmo recorte */
  query: string
  onClose: () => void
}

function baixar(blob: Blob, nome: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = nome
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

export default function ApresentacaoCEModal({ open, loading, html, error, query, onClose }: Props) {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const [pdf, setPdf] = useState(false)
  const [pptx, setPptx] = useState(false)
  const { scale, padY, contentH, slides, idx, go, onIframeLoad } = useSlidePager(open, iframeRef, wrapRef)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const exportarPdf = async () => {
    if (pdf) return
    setPdf(true)
    try {
      const nome = nomeArquivoRelatorio(iframeRef.current?.contentDocument?.title, 'Apresentação Ceará')
      const doc = iframeRef.current?.contentDocument?.documentElement?.outerHTML
      const res = await authFetch('/api/export-pdf', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ html: doc ? `<!DOCTYPE html>${doc}` : html, filename: nome }) })
      if (!res.ok) { notifyErro((await res.json().catch(() => ({}))).error || 'Não foi possível gerar o PDF.'); return }
      baixar(await res.blob(), `${nome}.pdf`)
    } catch { notifyErro('Falha ao gerar o PDF.') } finally { setPdf(false) }
  }

  const exportarPptx = async () => {
    if (pptx) return
    setPptx(true)
    try {
      const res = await authFetch(`/api/ce-gerar-relatorio${query}${query ? '&' : '?'}formato=pptx`)
      if (!res.ok) { notifyErro((await res.json().catch(() => ({}))).error || 'Não foi possível gerar o PPTX.'); return }
      const fname = /filename="?([^"]+)"?/.exec(res.headers.get('Content-Disposition') ?? '')?.[1] ?? 'apresentacao-ceara.pptx'
      baixar(await res.blob(), fname)
    } catch { notifyErro('Falha ao gerar o PPTX.') } finally { setPptx(false) }
  }

  const spin = <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
  return (
    <div className="fixed inset-0 z-[100] flex flex-col" style={{ background: 'rgba(13,31,60,.55)', backdropFilter: 'blur(2px)' }}>
      <div className="shrink-0 flex items-center justify-between px-5 py-3 bg-white border-b border-gray-200">
        <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.08em', color: '#0D1F3C' }} className="uppercase">Apresentação — Fortaleza Inclusiva</span>
        <div className="flex items-center gap-2">
          {html && !loading && (
            <>
              <button onClick={exportarPdf} disabled={pdf} className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-white disabled:opacity-60" style={{ background: '#2DBE7A', fontSize: 12, fontWeight: 700 }}>
                {pdf ? <>{spin} Gerando PDF…</> : <><FileText className="w-3.5 h-3.5" /> Baixar PDF</>}
              </button>
              <button onClick={exportarPptx} disabled={pptx} className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-white disabled:opacity-60" style={{ background: '#EA580C', fontSize: 12, fontWeight: 700 }}>
                {pptx ? <>{spin} Gerando PPTX…</> : <><Download className="w-3.5 h-3.5" /> Baixar PPTX</>}
              </button>
            </>
          )}
          <button onClick={onClose} className="flex items-center justify-center rounded-lg border border-gray-200 bg-gray-50 text-slate-500 hover:text-slate-700 transition-colors" style={{ width: 32, height: 32 }}>
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 relative" style={{ background: '#d7dbe2' }}>
        <div ref={wrapRef} className="absolute inset-0 overflow-hidden pl-[300px]">
          {loading ? (
            <div className="absolute inset-0"><CarregandoFI titulo="Gerando apresentação" /></div>
          ) : error ? (
            <div className="h-full flex items-center justify-center px-6" style={{ background: '#f5f8ff' }}>
              <div className="bg-white rounded-[6px] flex flex-col items-center text-center" style={{ padding: '36px 44px', border: '1px solid #d0daf0', maxWidth: 440 }}>
                <span style={{ fontSize: 24, fontWeight: 900, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#0D1F3C' }}>Não foi possível gerar a apresentação</span>
                <span style={{ marginTop: 8, fontSize: 14, color: '#64748b' }}>{error}</span>
              </div>
            </div>
          ) : html ? (
            <div style={{ width: SLIDE_W * scale, height: contentH * scale, margin: '0 auto', padding: `${padY}px 0`, boxSizing: 'content-box' }}>
              <div style={{ width: SLIDE_W, height: contentH, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
                <iframe ref={iframeRef} srcDoc={html} onLoad={onIframeLoad} title="Apresentação — Fortaleza Inclusiva" style={{ width: SLIDE_W, height: contentH, border: 'none', display: 'block' }} />
              </div>
            </div>
          ) : null}
        </div>
        {html && !loading && <SlideMask padY={padY} />}
        {html && !loading && <SlideTimeline slides={slides} idx={idx} onGo={go} />}
      </div>
    </div>
  )
}
