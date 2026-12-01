'use client'

import { useEffect, useRef, useState } from 'react'
import { HelpCircle, Share2, Send, Inbox, X } from 'lucide-react'
import { useCardActions, type CardMode } from '@/lib/cardActionsContext'

/**
 * Dúvidas / Compartilhar no header do painel — só o ícone, mesmo tamanho e estilo dos botões
 * Atualizar/Tela cheia (30×30, borda #A9B8D3). Antes ficavam na barra lateral. Cada um só aparece
 * se a ferramenta estiver liberada pro usuário (`tools`, ver src/lib/tool-access.ts). Entram
 * ANTES do Atualizar, pra Tela cheia continuar sendo o mais à direita (ver UI_PATTERNS.md).
 *
 * O botão de Dúvidas (no app logado) abre um popover com 2 chips lado a lado, no estilo do menu Relatórios:
 * "Enviar dúvida" (liga o modo que mostra o botão de dúvida nos cards; com o modo ligado o botão vira um X
 * que sai do modo) e "Minhas dúvidas" (abre a página com as dúvidas e respostas, com selo de resposta nova).
 */
const FERRAMENTAS: { mode: Exclude<CardMode, 'off'>; tool: string; label: string; Icon: typeof HelpCircle; cor: string; fundo: string }[] = [
  { mode: 'duvida', tool: 'duvida', label: 'Dúvidas', Icon: HelpCircle, cor: '#1B3A6B', fundo: 'rgba(27,58,107,0.1)' },
  { mode: 'compartilhar', tool: 'compartilhar', label: 'Compartilhar', Icon: Share2, cor: '#2DBE7A', fundo: 'rgba(45,190,122,0.12)' },
]

export default function CardToolButtons() {
  const { mode, setMode, tools, onMinhasDuvidas, duvidasUnread } = useCardActions()
  const [menu, setMenu] = useState(false)
  const raiz = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menu) return
    const fora = (e: MouseEvent) => { if (!raiz.current?.contains(e.target as Node)) setMenu(false) }
    document.addEventListener('mousedown', fora)
    return () => document.removeEventListener('mousedown', fora)
  }, [menu])

  return (
    <>
      {FERRAMENTAS.filter(f => tools.includes(f.tool)).map(({ mode: m, label, Icon, cor, fundo }) => {
        const ativo = mode === m
        const comMenu = m === 'duvida' && !!onMinhasDuvidas
        const botao = (
          <button
            key={m}
            onClick={() => (comMenu && !ativo ? setMenu(v => !v) : setMode(m))}
            title={comMenu && ativo ? 'Sair do modo dúvida' : label}
            aria-pressed={ativo}
            aria-haspopup={comMenu ? 'menu' : undefined}
            className="relative self-end flex items-center justify-center rounded-lg border transition-all shrink-0"
            style={{ width: 30, height: 30, border: `1px solid ${ativo ? `${cor}55` : '#A9B8D3'}`, background: ativo ? fundo : '#fff', color: ativo ? cor : '#64748B' }}
          >
            {comMenu && ativo ? <X className="w-3.5 h-3.5" /> : <Icon className="w-3.5 h-3.5" />}
            {comMenu && !ativo && duvidasUnread > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[14px] h-[14px] px-1 rounded-full bg-accent text-white text-[10px] font-bold flex items-center justify-center leading-none">{duvidasUnread}</span>
            )}
          </button>
        )
        if (!comMenu) return botao
        return (
          <div key={m} ref={raiz} className="relative self-end shrink-0">
            {botao}
            {menu && !ativo && (
              <div role="menu" className="absolute right-0 top-[36px] z-50 w-[380px] max-w-[92vw] rounded-xl border border-border bg-white shadow-elev-3 p-3.5">
                <div className="text-[10px] font-extrabold tracking-widest text-slate-400 uppercase mb-1.5">Dúvidas</div>
                <p className="text-[13px] leading-snug text-slate-700">
                  Ao escolher <strong>Enviar dúvida</strong>, um ícone <HelpCircle className="inline w-3.5 h-3.5 -mt-0.5" style={{ color: cor }} /> aparece no canto dos
                  gráficos e cards quando você passa o mouse. Clique nele no card sobre o qual quer perguntar e escreva a sua dúvida.
                </p>
                <p className="text-[13px] leading-snug text-slate-700 mt-1.5">
                  Em <strong>Minhas dúvidas</strong> você acompanha o que já enviou e lê as respostas da equipe. Quando chegar uma resposta nova, um número aparece aqui no botão.
                </p>
                <div className="flex gap-1.5 mt-3 whitespace-nowrap">
                <button role="menuitem" onClick={() => { setMode('duvida'); setMenu(false) }}
                  className="flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors hover:brightness-95"
                  style={{ borderColor: `${cor}66`, background: `${cor}14`, color: cor }}>
                  <Send className="w-3.5 h-3.5" />Enviar dúvida
                </button>
                <button role="menuitem" onClick={() => { onMinhasDuvidas?.(); setMenu(false) }}
                  className="flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors hover:brightness-95"
                  style={{ borderColor: `${cor}66`, background: `${cor}14`, color: cor }}>
                  <Inbox className="w-3.5 h-3.5" />Minhas dúvidas
                  {duvidasUnread > 0 && <span className="rounded-sm px-1.5 py-0.5 text-[10px] font-bold leading-none bg-accent text-white">{duvidasUnread}</span>}
                </button>
                </div>
              </div>
            )}
          </div>
        )
      })}
    </>
  )
}
