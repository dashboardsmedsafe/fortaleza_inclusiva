'use client'

import { HelpCircle, Share2 } from 'lucide-react'
import { useCardActions, type NavContext } from '@/lib/cardActionsContext'

interface Props {
  title: string
  navContext?: NavContext
}

export default function CardFloatBtn({ title, navContext }: Props) {
  const { mode, openDuvida, openCompartilhar } = useCardActions()
  if (mode === 'off') return null

  const isDuvida = mode === 'duvida'

  function handleClick(e: React.MouseEvent<HTMLButtonElement>) {
    e.stopPropagation()
    const cardEl = e.currentTarget.closest<HTMLElement>('.group')
    if (isDuvida) openDuvida(title, cardEl, navContext)
    else openCompartilhar(title, cardEl)
  }

  return (
    <button
      onClick={handleClick}
      title={isDuvida ? `Tirar dúvida sobre "${title}"` : `Compartilhar "${title}"`}
      className="absolute bottom-2 right-2 z-10 w-7 h-7 rounded-lg flex items-center justify-center shadow-md text-white opacity-0 group-hover:opacity-100 transition-all hover:scale-110 active:scale-95"
      style={{ background: isDuvida ? '#1B3A6B' : '#2DBE7A' }}
    >
      {isDuvida ? <HelpCircle className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
    </button>
  )
}
