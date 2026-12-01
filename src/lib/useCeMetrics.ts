import { useEffect, useRef, useState } from 'react'
import { authFetch } from '@/lib/authFetch'

/** Busca uma rota /api/ce-*-metrics quando a aba fica ativa e sempre que a URL muda (cidade/grupo/vacina). */
export function useCeMetrics<T>(url: string, active: boolean, force: boolean) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const seq = useRef(0)
  const last = useRef<string | null>(null)
  useEffect(() => {
    if (!active || last.current === url) return
    last.current = url
    const mine = ++seq.current
    setLoading(true)
    authFetch(url, force ? { cache: 'no-store' } : undefined)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((j) => { if (mine === seq.current) { setData(j); setLoading(false) } })
  }, [active, url, force])
  return { data, loading }
}
