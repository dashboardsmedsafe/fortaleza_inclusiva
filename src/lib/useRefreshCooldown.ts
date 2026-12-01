import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Evita cliques repetidos no botão "Atualizar": depois de disparar, fica
 * bloqueado por `cooldownMs` (60s por padrão), ignorando novos cliques.
 */
export function useRefreshCooldown(cooldownMs = 60_000) {
  const [onCooldown, setOnCooldown] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  const trigger = useCallback((fn: () => void) => {
    if (onCooldown) return
    fn()
    setOnCooldown(true)
    timer.current = setTimeout(() => setOnCooldown(false), cooldownMs)
  }, [onCooldown, cooldownMs])

  return { onCooldown, trigger }
}
