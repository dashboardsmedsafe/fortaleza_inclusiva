import { useSyncExternalStore } from 'react'

/**
 * Hover cruzado mapa × lista de municípios SEM estado no React da tela. Antes o `cidadeHover` vivia num `useState` da view: a cada troca de
 * município a view inteira (gráficos, tabelas, ~224 paths do mapa) renderizava de novo e a transição ficava pesada. Aqui o valor mora num
 * mini-store por tela (`useState(criarCidadeHover)` na view — não re-renderiza ela) e só os dois pedaços minúsculos que desenham o realce
 * assinam (`useCidadeHover`).
 */
export interface CidadeHoverStore {
  get: () => string | null
  set: (nome: string | null) => void
  subscribe: (fn: () => void) => () => void
}

export function criarCidadeHover(): CidadeHoverStore {
  let valor: string | null = null
  const ouvintes = new Set<() => void>()
  return {
    get: () => valor,
    set: (nome) => {
      if (nome === valor) return
      valor = nome
      ouvintes.forEach(f => f())
    },
    subscribe: (fn) => { ouvintes.add(fn); return () => { ouvintes.delete(fn) } },
  }
}

const SEM_OUVINTE = () => () => {}

/** Nome do município em destaque (ou null). Sem store → sempre null. */
export function useCidadeHover(store?: CidadeHoverStore): string | null {
  return useSyncExternalStore(store ? store.subscribe : SEM_OUVINTE, store ? store.get : () => null, () => null)
}
