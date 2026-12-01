export function Skeleton({ className = '', style }: { className?: string; style?: React.CSSProperties }) {
  // bg-slate-200 (não -100): o fundo do app é quase branco (#f5f8ff) — -100
  // (#f1f5f9) fica indistinguível dele, principalmente sob animate-pulse
  // (achado 2026-09-29, ver UI_HISTORY.md).
  return <div className={`animate-pulse bg-slate-200 rounded-lg ${className}`} style={style} />
}

/** Placeholder genérico pra aba/painel ainda carregando (gráfico + tabela). */
export function TabSkeleton() {
  return (
    <div className="flex-1 min-h-0 flex flex-col gap-[10px]">
      <div className="flex gap-[10px] shrink-0" style={{ height: 260 }}>
        <Skeleton className="flex-1" />
        <Skeleton className="flex-1" />
      </div>
      <Skeleton className="flex-1" />
    </div>
  )
}

/** Placeholder no FORMATO real de um painel: linha de KPI (mesma altura
 * h-[108px] dos KpiCard/AreaCard reais) + conteúdo abaixo — usar no lugar de
 * spinner/texto "Carregando..." no gate de "ainda não tem dado nenhum" de
 * um painel. `kpis` = nº de cards coloridos da linha (bater com o real evita
 * o layout "pular" quando o dado chega). `cols` = nº de blocos de conteúdo
 * lado a lado abaixo (1 = card único tipo mapa/tabela, 2 = grid de 2).
 * `leftWidth` = largura fixa em px da 1ª coluna (painel com mapa estreito +
 * conteúdo largo, ex.: 393/345/635 — mesma largura do `w-[393px]`/grid do
 * layout real; sem isso os dois blocos saem 50/50 e destoam do real).
 * ponytail: geometria aproximada, não pixel-perfect por painel — upgrade
 * pra layout bespoke só se algum painel destoar muito visualmente. */
export function PanelSkeleton({ kpis = 4, cols = 2, leftWidth }: { kpis?: number; cols?: 1 | 2; leftWidth?: number }) {
  return (
    <div className="flex-1 min-h-0 flex flex-col gap-[10px]">
      {kpis > 0 && (
        <div className="flex gap-[10px] shrink-0">
          {Array.from({ length: kpis }).map((_, i) => (
            <Skeleton key={i} className="flex-1" style={{ height: 108 }} />
          ))}
        </div>
      )}
      <div className="flex-1 min-h-0 flex gap-[10px]">
        <Skeleton className={leftWidth ? 'shrink-0' : 'flex-1'} style={leftWidth ? { width: leftWidth } : undefined} />
        {cols === 2 && <Skeleton className="flex-1" />}
      </div>
    </div>
  )
}
