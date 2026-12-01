'use client'

import { useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import AuthPage from '@/components/AuthPage'
import ApresentacaoDashboard from '@/components/ApresentacaoDashboard'
import { CardActionsProvider } from '@/lib/cardActionsContext'
import { supabase } from '@/lib/supabase'
import { useFullscreenPresentation } from '@/lib/useFullscreenPresentation'

// ponytail: sem sidebar/papéis — só login + painel; dev (NODE_ENV !== 'production') pula o login como no projeto original
const DEV_USER = { id: '00000000-0000-0000-0000-000000000000', email: 'dev@local' } as User

export default function AppClient() {
  const [user, setUser] = useState<User | null | undefined>(undefined)
  const { isPresenting, togglePresentation } = useFullscreenPresentation()

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') { setUser(DEV_USER); return }
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setUser(s?.user ?? null))
    return () => subscription.unsubscribe()
  }, [])

  if (user === undefined) return null
  if (!user) return <AuthPage onAuth={() => {}} />
  return (
    <CardActionsProvider userEmail={user.email ?? null} userName={user.email ?? null} isAdmin={false} tools={[]} onMinhasDuvidas={() => {}} duvidasUnread={0}>
      <ApresentacaoDashboard onTogglePresentation={togglePresentation} isPresenting={isPresenting} />
    </CardActionsProvider>
  )
}
