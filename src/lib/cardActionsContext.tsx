'use client'

import { createContext, useContext, useState, useCallback, type ReactNode } from 'react'

export type CardMode = 'off' | 'duvida' | 'compartilhar'
export interface NavContext { page?: string; tab?: string; subtab?: string }

interface CardActionsCtx {
  /** Ferramentas liberadas pro usuário (ver src/lib/tool-access.ts) — os botões Dúvidas/Compartilhar do header se baseiam nisso. */
  tools: string[]
  /** Usuário admin (efetivo, já considerando "ver como") — ex.: só o admin vê o seletor Pacto | Primeira Infância do menu Relatórios. */
  isAdmin: boolean
  /** Abre a página Minhas Dúvidas (só o app logado passa). */
  onMinhasDuvidas?: () => void
  /** Respostas novas nas dúvidas do usuário (selo no botão de dúvidas). */
  duvidasUnread: number
  mode: CardMode
  setMode: (m: CardMode) => void
  openDuvida: (title?: string, cardEl?: HTMLElement | null, nav?: NavContext) => void
  openCompartilhar: (title?: string, cardEl?: HTMLElement | null) => void
}

const Ctx = createContext<CardActionsCtx | null>(null)

/** Como useCardActions, mas devolve null fora do provider (componentes que também rodam em páginas sem ele). */
export function useCardActionsOpcional() { return useContext(Ctx) }

export function useCardActions() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useCardActions outside CardActionsProvider')
  return ctx
}

interface ProviderProps {
  children: ReactNode
  userEmail: string | null
  userName: string | null
  isAdmin: boolean
  /** Painéis públicos (sem login) não passam: sem ferramentas, sem botões no header. */
  tools?: string[]
  onMinhasDuvidas?: () => void
  duvidasUnread?: number
}

const SEM_FERRAMENTAS: string[] = []

export function CardActionsProvider({ children, userEmail, userName, isAdmin, tools = SEM_FERRAMENTAS, onMinhasDuvidas, duvidasUnread = 0 }: ProviderProps) {
  const [mode, setModeRaw] = useState<CardMode>('off')
  const [duvidaOpen, setDuvidaOpen] = useState(false)
  const [compartilharOpen, setCompartilharOpen] = useState(false)
  const [pendingTitle, setPendingTitle] = useState<string | undefined>()
  const [pendingEl, setPendingEl] = useState<HTMLElement | null>(null)
  const [pendingNav, setPendingNav] = useState<NavContext | undefined>(undefined)

  const setMode = useCallback((m: CardMode) => {
    setModeRaw(prev => (prev === m ? 'off' : m))
  }, [])

  const openDuvida = useCallback((title?: string, cardEl?: HTMLElement | null, nav?: NavContext) => {
    setPendingTitle(title)
    setPendingEl(cardEl ?? null)
    setPendingNav(nav)
    setDuvidaOpen(true)
  }, [])

  const openCompartilhar = useCallback((title?: string, cardEl?: HTMLElement | null) => {
    setPendingTitle(title)
    setPendingEl(cardEl ?? null)
    setCompartilharOpen(true)
  }, [])

  return (
    <Ctx.Provider value={{ tools, isAdmin, onMinhasDuvidas, duvidasUnread, mode, setMode, openDuvida, openCompartilhar }}>
      {children}

      {duvidaOpen && (
        <DuvidaModalLazy
          cardTitle={pendingTitle}
          cardEl={pendingEl}
          navContext={pendingNav}
          userEmail={userEmail}
          userName={userName}
          onClose={() => setDuvidaOpen(false)}
        />
      )}
      {compartilharOpen && (
        <CompartilharModalLazy
          cardTitle={pendingTitle}
          cardEl={pendingEl}
          userEmail={userEmail}
          userName={userName}
          isAdmin={isAdmin}
          onClose={() => setCompartilharOpen(false)}
        />
      )}
    </Ctx.Provider>
  )
}

import dynamic from 'next/dynamic'
const DuvidaModalLazy    = dynamic(() => import('@/components/DuvidaModal'),    { ssr: false })
const CompartilharModalLazy = dynamic(() => import('@/components/CompartilharModal'), { ssr: false })
