'use client'

import ApresentacaoDashboard from '@/components/ApresentacaoDashboard'
import { useFullscreenPresentation } from '@/lib/useFullscreenPresentation'

export default function AppClient() {
  const { isPresenting, togglePresentation } = useFullscreenPresentation()
  return <ApresentacaoDashboard onTogglePresentation={togglePresentation} isPresenting={isPresenting} />
}
