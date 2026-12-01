import { STRIPE_COLORS } from '@/lib/brand'

/** Faixa listrada de rodapé (cores da marca) — antes só existia no shell
 *  autenticado (app-client.tsx); extraída pra reaproveitar também nos
 *  painéis públicos (PublicPpaicClient.tsx, PublicEducacaoClient.tsx),
 *  pedido do usuário 2026-09-25. */
export default function BrandStripe() {
  return (
    <div
      className="h-[2px] shrink-0"
      style={{
        background: `repeating-linear-gradient(90deg, ${STRIPE_COLORS.map((c, i) => `${c} ${i * 32}px, ${c} ${(i + 1) * 32}px`).join(', ')})`,
      }}
    />
  )
}
