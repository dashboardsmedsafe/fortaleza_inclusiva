/**
 * Cor única dos botões de exportar relatório/apresentação por versão de capa
 * (`?capa=pi`, ver tools `rel-*` × `rel-*-pi` em tool-access.ts) — padrão
 * 2026-09-28 (a pedido do usuário): TODO botão que gera a versão Pacto pelas
 * Crianças usa este azul, TODO botão que gera a versão Primeira Infância usa
 * este amarelo — em qualquer painel, independente da cor "própria" daquele
 * relatório (antes cada um tinha uma cor diferente: verde, navy, laranja...
 * o usuário achou parecido demais e pediu uma cor única e clara por versão).
 * Documentado em docs/ui-core/UI_PATTERNS.md.
 */
export const CAPA_PACTOS_BTN = {
  background: 'rgba(37,99,235,.12)', borderColor: 'rgba(37,99,235,.4)', color: '#2563EB',
} as const

export const CAPA_PI_BTN = {
  background: 'rgba(234,179,8,.18)', borderColor: 'rgba(234,179,8,.5)', color: '#CA8A04',
} as const
