'use client'

import { useEffect, useState } from 'react'

// ── Escala automática por resolução de tela ─────────────────────────────────
// O dashboard usa medidas fixas (px) desenhadas pra 1080p — em telas menores
// (ex.: 720p em monitor/TV de painel) o layout corta/soma por causa dos
// containers com h-screen/overflow-hidden espalhados pelas views. Em vez de
// reescrever a UI toda pra responsiva, aplica o mesmo "Ctrl -" que a pessoa já
// fazia na mão, automático — proporcional ao tamanho real da janela.
//
// Usa transform: scale() num wrapper com largura/altura compensadas, e NÃO
// CSS zoom — zoom não reescala corretamente elementos com 100vh/100dvh
// (bug conhecido do Chromium: unidades de viewport continuam medindo a tela
// "real", ignorando o zoom, sobrando espaço em branco embaixo). O wrapper aqui
// tem tamanho definido por porcentagem (não vh), então cascata certo pros
// containers raiz — que por isso usam h-full/min-h-full, não h-screen/100dvh.
const DESIGN_W = 1920
const DESIGN_H = 1080
const MIN_SCALE = 0.5 // não deixa encolher além disso — melhor cortar um pouco que virar miniatura
// Abaixo desse valor a diferença já é real (ex.: 720p). Acima, é só a barra de
// abas/endereço do navegador comendo uma fatia da altura — normal em QUALQUER
// resolução, inclusive 1080p, e não deve disparar zoom.
const NO_ZOOM_THRESHOLD = 0.88

const BOOST = 1.15 // pedido do usuário: escala padrão ficava pequena demais, sobe 15% (voltou ao valor original 2026-11-12: tirar o boost e baixar DESIGN_H deixou o 1080p pequeno)

function computeScale() {
  const raw = Math.min(1, window.innerWidth / DESIGN_W, window.innerHeight / DESIGN_H)
  if (raw >= NO_ZOOM_THRESHOLD) return 1
  return Math.min(1, Math.max(MIN_SCALE, raw * BOOST))
}

export default function AutoZoom({ children }: { children: React.ReactNode }) {
  const [scale, setScale] = useState(1)

  // Escala atual em CSS (`--az`): portais no <body> (tooltips) ficam FORA deste wrapper e não escalam sozinhos — usam `scale(var(--az))`.
  useEffect(() => { document.documentElement.style.setProperty('--az', String(scale)) }, [scale])

  useEffect(() => {
    // Janela minimizada reporta 0×0 (ou quase): calcular aí cravava escala 0.5 e, ao restaurar, nem sempre vinha um 'resize' pra corrigir
    // (bug 2026-11-12: minimizar e voltar deixava o painel deslocado/pequeno até Ctrl+Shift+R). Ignora medida inválida.
    const update = () => { if (window.innerWidth < 300 || window.innerHeight < 300) return; setScale(computeScale()) }
    update()
    window.addEventListener('resize', update)
    // Entrar/sair de tela cheia (modo apresentação, ver togglePresentation nos
    // *Client.tsx) muda window.innerWidth/innerHeight sem sempre disparar
    // 'resize' a tempo do valor final — pega o layout no meio da transição
    // (scale errado, elementos fora do lugar ao voltar ao normal, achado
    // 2026-09-25). requestAnimationFrame garante que o browser já terminou
    // de aplicar as dimensões da janela antes de recalcular.
    // Sair da tela cheia anima a janela: o tamanho final pode chegar DEPOIS do rAF (escala ficava em 1 com a janela menor → painel "engordava" e
    // a página ganhava rolagem vertical, achado 2026-11-16). Recalcula de novo em 150/500ms e também no resize do visualViewport.
    const onFullscreenChange = () => { requestAnimationFrame(update); setTimeout(update, 150); setTimeout(update, 500) }
    window.visualViewport?.addEventListener('resize', update)
    document.addEventListener('fullscreenchange', onFullscreenChange)
    // ao restaurar a janela/voltar pra aba o tamanho final pode chegar sem 'resize'
    const onVolta = () => requestAnimationFrame(update)
    document.addEventListener('visibilitychange', onVolta)
    window.addEventListener('focus', onVolta)
    return () => {
      document.removeEventListener('visibilitychange', onVolta)
      window.removeEventListener('focus', onVolta)
      window.removeEventListener('resize', update)
      window.visualViewport?.removeEventListener('resize', update)
      document.removeEventListener('fullscreenchange', onFullscreenChange)
    }
  }, [])

  // SEMPRE o mesmo elemento (nunca alterna Fragment/div) — em scale=1 os
  // estilos abaixo já são um no-op (100%/scale(1)), então visualmente é
  // idêntico a não ter wrapper nenhum. Alternar entre <>{children}</> e
  // <div>{children}</div> conforme o scale cruza NO_ZOOM_THRESHOLD fazia o
  // React tratar como troca de tipo de elemento na mesma posição da árvore —
  // desmonta e remonta TUDO por baixo (inclusive o estado de navegação do
  // app-client, que resetava pra "chat") toda vez que um resize (inclusive
  // zoom do navegador) cruzava essa fronteira (bug real, achado 2026-09-04).
  return (
    <div
      style={{
        width: `${100 / scale}%`,
        height: `${100 / scale}%`,
        transform: `scale(${scale})`,
        transformOrigin: 'top left',
      }}
    >
      {children}
    </div>
  )
}
