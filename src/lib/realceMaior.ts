/**
 * Valor do MAIOR em negrito, os demais normais — padrão de todo gráfico de barras de 1 série (horizontal e colunas). Os rótulos de valor são desenhados por cada tela
 * (LabelList do Recharts, 23+ usos), então a regra é aplicada no DOM: `lista` = o <g class="recharts-label-list"> da série; filhos na ordem dos dados; `lider` = índice do maior.
 * Rótulo com <tspan> (ex.: "78,0%" + " 352 de 451"): o líder mantém o que a tela escreveu; rótulo de texto simples ganha negrito.
 */
export function realceRotuloMaior(lista: Element | null | undefined, lider: number) {
  if (!lista) return
  Array.from(lista.children).forEach((item, i) => {
    const textos = item.matches('text') ? [item] : Array.from(item.querySelectorAll('text'))
    textos.forEach(t => {
      const partes = Array.from(t.querySelectorAll('tspan')) as SVGElement[]
      if (i === lider) {
        if (partes.length === 0) (t as SVGElement).style.fontWeight = '700'
        else { (t as SVGElement).style.fontWeight = ''; partes.forEach(p => { p.style.fontWeight = '' }) }
      } else {
        ;(t as SVGElement).style.fontWeight = '400'
        partes.forEach(p => { p.style.fontWeight = '400' })
      }
    })
  })
}
