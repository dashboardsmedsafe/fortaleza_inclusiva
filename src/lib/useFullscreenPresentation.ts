import { useCallback, useEffect, useState } from 'react'

/** Estado "modo apresentação" (tela cheia) — igual em app-client.tsx,
 *  PublicPpaicClient.tsx e PublicEducacaoClient.tsx (3 cópias idênticas antes
 *  dessa extração). Sincroniza com a Fullscreen API do browser (ESC sai sem
 *  passar pelo botão) e com o AutoZoom.tsx (que escuta 'fullscreenchange' pra
 *  recalcular a escala — sem isso o layout ficava com elementos fora do
 *  lugar ao voltar do modo apresentação, achado 2026-09-25). */
export function useFullscreenPresentation() {
  const [isPresenting, setIsPresenting] = useState(false)

  useEffect(() => {
    const handler = () => { if (!document.fullscreenElement) setIsPresenting(false) }
    document.addEventListener('fullscreenchange', handler)
    return () => document.removeEventListener('fullscreenchange', handler)
  }, [])

  const togglePresentation = useCallback(() => {
    if (!isPresenting) {
      document.documentElement.requestFullscreen().catch(() => {})
      setIsPresenting(true)
    } else {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
      setIsPresenting(false)
    }
  }, [isPresenting])

  return { isPresenting, togglePresentation }
}
