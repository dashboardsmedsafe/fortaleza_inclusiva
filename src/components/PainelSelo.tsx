import type { LucideIcon } from 'lucide-react'

/** Selo do painel no cabeçalho (2026-10-29): quadradinho em degradê da cor do painel (paleta do logo PPi) com o ícone dele. */
export default function PainelSelo({ icon: Icon, cor }: { icon: LucideIcon; cor: string }) {
  return (
    <span
      className="flex items-center justify-center shrink-0 text-white rounded-[10px]"
      style={{ width: 38, height: 38, background: `linear-gradient(135deg, ${cor} 0%, ${cor}CC 55%, #0B1B3A 190%)`, boxShadow: `0 2px 6px ${cor}55` }}
    >
      <Icon className="w-[18px] h-[18px]" strokeWidth={2.2} />
    </span>
  )
}
