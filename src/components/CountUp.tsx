'use client'

import { useEffect, useState } from 'react'

const NUM = /-?[\d.,]*\d/

/** Anima um número já formatado (string) subindo de 0 até o valor, mantendo
 * prefixo/sufixo/separadores pt-BR intactos — drop-in: troca `{valor}` por
 * `<CountUp>{valor}</CountUp>`, sem mexer em mais nada do componente.
 * ponytail: não anima string sem número (ex.: "-", "N/A") — só ecoa o texto. */
export default function CountUp({ children, duration = 1000 }: { children: string; duration?: number }) {
  const text = String(children ?? '')
  const match = text.match(NUM)
  const [display, setDisplay] = useState(() => (match ? text.replace(match[0], zeroLike(match[0])) : text))

  useEffect(() => {
    const m = text.match(NUM)
    if (!m) return // texto sem número: só ecoa o próprio texto (ver `out` abaixo)
    const raw = m[0]
    const decimals = (raw.split(',')[1] ?? '').length
    const target = Number(raw.replace(/\./g, '').replace(',', '.'))
    const start = performance.now()
    let frame = requestAnimationFrame(tick)
    function tick(now: number) {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      const formatted = (target * eased).toLocaleString('pt-BR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
      setDisplay(text.replace(raw, formatted))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    return () => cancelAnimationFrame(frame)
  }, [text, duration])

  // .av-num só anima dentro do Painel Ao Vivo (.av-scene em globals.css); o atraso varia por texto
  // pra os números não "respirarem" todos juntos.
  const h = [...text].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7)
  const out = match ? display : text // sem número não anima: mostra o texto atual, sem passar por estado
  return <span className="av-num" style={{ animationDelay: `${1600 + (h % 24) * 100}ms`, animationDuration: `${3000 + (h % 5) * 450}ms` }}>{out}</span>
}

function zeroLike(raw: string) {
  const decimals = (raw.split(',')[1] ?? '').length
  return decimals ? '0,' + '0'.repeat(decimals) : '0'
}
