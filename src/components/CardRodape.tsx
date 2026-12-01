/**
 * Rodapé de card (gráfico ou tabela): a FAIXA de 30px embaixo do conteúdo — 8px de respiro + linha de Fonte (~14px, centrada na vertical) + 8px até a borda.
 * O topo da faixa é o limite do conteúdo; sem nada dentro, ela fica vazia (globals.css cria a faixa vazia nos cards que não usam este componente).
 * Referência de distância: "Taxa de Mortalidade Infantil (2025) | Por Cidade". O padding de baixo do card e o gap-* são descontados em globals.css/aqui
 * (regras `.gap-N > .card-rodape` em globals.css), então não é preciso mexer no card. Deve ser FILHO DIRETO do card. Usar como último filho antes de CardNota/CardFloatBtn.
 */
export default function CardRodape({ children, className = '', align = 'right' }: { children?: React.ReactNode; className?: string; align?: 'left' | 'right' }) {
  return (
    <div style={{ fontSize: 11 }} className={`card-rodape text-slate-400 ${align === 'left' ? 'text-left justify-start' : 'text-right justify-end'} h-[30px] flex items-center shrink-0 ${className}`}>{children}</div>
  )
}
