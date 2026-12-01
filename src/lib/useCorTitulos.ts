import { useEffect } from 'react'

/** Cor dos títulos de card (`.chart-title`) segue a aba ativa (2026-10-29): grava --tc/--tt no <main data-view> da página
 *  (ver globals.css). `bg` undefined = não mexe (ex.: view embutida em outro painel, que já define a cor). */
export function useCorTitulos(bg?: string) {
  useEffect(() => {
    const el = document.querySelector<HTMLElement>('[data-view]')
    if (!el || !bg) return
    el.style.setProperty('--tc', bg)
    el.style.setProperty('--tt', `color-mix(in srgb, ${bg} 78%, #000)`)
    return () => { el.style.removeProperty('--tc'); el.style.removeProperty('--tt') }
  }, [bg])
}
