'use client'

import { useState } from 'react'
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LabelList, ReferenceLine } from 'recharts'
import { useCeMetrics } from '@/lib/useCeMetrics'
import { Skeleton } from './Skeleton'
import CountUp from '@/components/CountUp'
import CardFloatBtn from '@/components/CardFloatBtn'
import CardRodape from './CardRodape'
import CardNota from '@/components/CardNota'

interface Nascidos { anoRecente: number | null; totalRecente: number; variacao: number; porAno: { ano: number; total: number }[] }
interface Materna { anoRecente: number; obitos: number; taxa: number; porAno: { ano: number; taxa: number; obitos: number }[] }
type Grupo = 'Infantil' | 'Neonatal' | 'Pós-neonatal'
interface Infantil {
  anoRecente: number; taxaTotais: number; taxaEvitaveis: number
  porAno: { ano: number; taxaTotais: number; taxaEvitaveis: number; obitosTotais: number; obitosEvitaveis: number }[]
}
type Aba = 'nascidos' | 'materna' | 'infantil'

const GRUPOS: Grupo[] = ['Infantil', 'Neonatal', 'Pós-neonatal']
const COR_NASC = '#2DBE7A', COR_MAT = '#E86F3A', COR_TOTAIS = '#E86F3A', COR_EVIT = '#1B3A6B'
const NAV = { page: 'Painel - Fortaleza Inclusiva', tab: 'Nascidos Vivos e Mortalidade' }
const fmt = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
const ABAS: { id: Aba; label: string; cor: string }[] = [
  { id: 'nascidos', label: 'Nascidos Vivos', cor: '#1B5E42' },
  { id: 'materna', label: 'Mortalidade Materna', cor: '#B94A1E' },
  { id: 'infantil', label: 'Mortalidade Infantil', cor: '#1B3A6B' },
]

function Kpi({ cor, titulo, itens, nota }: { cor: string; titulo: string; itens: { valor: number; rotulo: string; extra?: React.ReactNode }[]; nota: string }) {
  return (
    <div className="relative group rounded-[6px] p-4 kpi-grad" style={{ background: cor }}>
      <p className="text-xs font-bold text-white/80 uppercase tracking-widest pb-2 mb-3 border-b border-white/15 pr-5">{titulo}</p>
      <div className="flex gap-10">
        {itens.map((i) => (
          <div key={i.rotulo}>
            <p className="text-2xl font-bold text-white leading-none"><CountUp>{fmt(i.valor)}</CountUp>{i.extra}</p>
            <p className="text-xs text-white/80 mt-1.5 uppercase tracking-wide">{i.rotulo}</p>
          </div>
        ))}
      </div>
      <CardNota tone="dark" texto={nota} />
      <CardFloatBtn navContext={NAV} title={titulo} />
    </div>
  )
}

const Leg = ({ cor, nome }: { cor: string; nome: string }) => (
  <span className="flex items-center gap-1.5 text-xs text-slate-500"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: cor }} />{nome}</span>
)

export default function IndicadoresCEView({ cidade, active = true, forceOnMount = false }: { cidade: string | null; active?: boolean; forceOnMount?: boolean }) {
  const [aba, setAba] = useState<Aba>('nascidos')
  const [grupo, setGrupo] = useState<Grupo>('Infantil')
  const q = cidade ? `cidade=${encodeURIComponent(cidade)}` : ''
  const nasc = useCeMetrics<Nascidos>(`/api/ce-nascidos-vivos-metrics?${q}`, active, forceOnMount)
  const mat = useCeMetrics<Materna>(`/api/ce-mortalidade-materna-metrics?${q}`, active, forceOnMount)
  const inf = useCeMetrics<Infantil>(`/api/ce-mortalidade-infantil-metrics?grupo=${encodeURIComponent(grupo)}&${q}`, active, forceOnMount)

  if ((nasc.loading && !nasc.data) || (mat.loading && !mat.data) || (inf.loading && !inf.data)) {
    return <div className="flex-1 flex flex-col gap-[10px] p-[10px]"><Skeleton className="h-[110px]" /><Skeleton className="flex-1" /></div>
  }

  const n = nasc.data, m = mat.data, i = inf.data
  const media = n && n.porAno.length ? n.porAno.reduce((s, r) => s + r.total, 0) / n.porAno.length : 0
  const titulo = aba === 'nascidos' ? 'Nascidos Vivos | Por Ano' : aba === 'materna' ? 'Taxa de Mortalidade Materna | Por Ano' : `Taxa de Mortalidade ${grupo} | Por Ano`
  const fonte = aba === 'nascidos' ? 'Fonte: Sistema de Informações sobre Nascidos Vivos (SINASC)' : 'Fonte: Sistema de Informações sobre Mortalidade (SIM)'
  const nota = aba === 'nascidos'
    ? 'Nascidos vivos por ano, por município de residência da mãe (SINASC). A linha tracejada é a média dos anos mostrados.'
    : aba === 'materna'
      ? 'Óbitos maternos por 100 mil nascidos vivos, ano a ano. Em município com poucos nascimentos a taxa oscila muito com 1 óbito a mais ou a menos.'
      : 'Óbitos por mil nascidos vivos, ano a ano: totais e por causas evitáveis (redutíveis por ações de saúde).'
  const eixoX = { dataKey: 'ano', height: 20, tickMargin: 2, tick: { fontSize: 12, fill: '#64748b' }, axisLine: false, tickLine: false } as const
  const tip = { fontSize: 12, borderRadius: 6, border: '1px solid #e2e8f0' }
  const rotuloLinha = (serie: { ano: number }[], texto: (idx: number, v: number) => [string, string]) =>
    ({ key, x = 0, y = 0, value = 0, index = 0 }: { key?: string; x?: number; y?: number; value?: number; index?: number }) => {
      const first = index === 0, last = index === serie.length - 1
      const anchor = first ? 'start' : last ? 'end' : 'middle'
      const lx = first ? x + 6 : last ? x - 6 : x
      const [a, b] = texto(index, value)
      return <g key={key}><text x={lx} y={y - 26} textAnchor={anchor} fill="#1e293b" fontSize={12} fontWeight={600}>{a}</text><text x={lx} y={y - 12} textAnchor={anchor} fill="#64748b" fontSize={12}>{b}</text></g>
    }

  return (
    <div className="flex-1 flex flex-col min-h-0 px-[10px] pb-[10px] pt-[10px] gap-[10px]">
      <div className="shrink-0 grid grid-cols-3 gap-[10px]">
        {n && <Kpi cor="#1B5E42" titulo={`Nascidos Vivos (${n.anoRecente ?? '—'})`}
          itens={[{ valor: n.totalRecente, rotulo: 'Nascidos vivos', extra: n.porAno.length >= 2 && Math.abs(n.variacao) >= 0.5
            ? <span className="inline-flex items-center rounded-sm px-1.5 py-0.5 ml-2 align-middle" style={{ fontSize: 11, fontWeight: 700, background: 'rgba(255,255,255,.18)' }} title="Variação vs ano anterior">{n.variacao >= 0 ? '↑' : '↓'} {Math.abs(n.variacao).toFixed(0)}%</span> : null }]}
          nota="Total de nascidos vivos no ano mais recente, por município de residência da mãe (SINASC). A seta mostra a variação em relação ao ano anterior (não indica melhora ou piora)." />}
        {m && <Kpi cor="#B94A1E" titulo={`Mortalidade Materna (${m.anoRecente})`}
          itens={[{ valor: m.obitos, rotulo: 'Óbitos maternos' }, { valor: m.taxa, rotulo: 'Taxa (por 100 mil)' }]}
          nota="Óbitos maternos declarados no ano mais recente e a taxa por 100 mil nascidos vivos (SIM/SINASC)." />}
        {i && <Kpi cor="#1B3A6B" titulo={`Mortalidade ${grupo} (${i.anoRecente})`}
          itens={[{ valor: i.taxaTotais, rotulo: 'Óbitos totais (por mil)' }, { valor: i.taxaEvitaveis, rotulo: 'Evitáveis (por mil)' }]}
          nota="Taxa de óbitos por mil nascidos vivos no ano mais recente, no grupo etário escolhido (SIM/SINASC)." />}
      </div>

      <div className="relative group flex-1 min-h-0 bg-card border border-border rounded-[6px] pt-2 px-4 pb-4 flex flex-col overflow-hidden">
        <div className="mb-2 pb-2 border-b border-border pr-5 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-1.5">
            {ABAS.map((a) => (
              <button key={a.id} onClick={() => setAba(a.id)} className="px-3 py-1 rounded-md text-xs font-bold border transition-all"
                style={aba === a.id ? { background: a.cor, borderColor: a.cor, color: '#fff' } : { background: '#fff', borderColor: '#e2e8f0', color: '#64748b' }}>
                {a.label}
              </button>
            ))}
            {aba === 'infantil' && (
              <>
                <span className="w-px h-4 bg-border mx-1" />
                {GRUPOS.map((g) => (
                  <button key={g} onClick={() => setGrupo(g)} className="px-2.5 py-0.5 rounded-md text-xs font-semibold border transition-all"
                    style={grupo === g ? { background: '#475569', borderColor: '#475569', color: '#fff' } : { background: '#fff', borderColor: '#e2e8f0', color: '#64748b' }}>
                    {g}
                  </button>
                ))}
              </>
            )}
          </div>
          <p className="chart-title mr-[18px]">{titulo}</p>
        </div>
        {aba === 'infantil' && <div className="flex gap-3 mb-1"><Leg cor={COR_TOTAIS} nome="Óbitos totais" /><Leg cor={COR_EVIT} nome="Causas evitáveis" /></div>}

        <div className="flex-1 min-h-0">
          <ResponsiveContainer width="100%" height="100%">
            {aba === 'nascidos' && n ? (
              <AreaChart data={n.porAno} margin={{ top: 56, right: 80, left: 10, bottom: 0 }}>
                <defs><linearGradient id="gNascCE" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={COR_NASC} stopOpacity={0.8} /><stop offset="95%" stopColor={COR_NASC} stopOpacity={0.2} /></linearGradient></defs>
                <XAxis {...eixoX} />
                <YAxis domain={['auto', 'auto']} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} width={44} tickFormatter={(v) => Number(v).toLocaleString('pt-BR')} />
                <Tooltip formatter={(v: number) => [Number(v).toLocaleString('pt-BR'), 'Nascidos vivos']} contentStyle={tip} />
                <ReferenceLine y={media} stroke="#94a3b8" strokeDasharray="4 2" label={{ value: `média ${Math.round(media).toLocaleString('pt-BR')}`, position: 'insideBottomLeft', fontSize: 12, fill: '#94a3b8' }} />
                <Area type="monotone" dataKey="total" stroke={COR_NASC} strokeWidth={2} fill="url(#gNascCE)" dot={{ fill: COR_NASC, r: 5, strokeWidth: 2, stroke: '#fff' }}
                  label={rotuloLinha(n.porAno, (_, v) => [v.toLocaleString('pt-BR'), 'nascidos vivos'])} />
              </AreaChart>
            ) : aba === 'materna' && m ? (
              <AreaChart data={m.porAno} margin={{ top: 56, right: 80, left: 10, bottom: 0 }}>
                <defs><linearGradient id="gMatCE" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={COR_MAT} stopOpacity={0.8} /><stop offset="95%" stopColor={COR_MAT} stopOpacity={0.2} /></linearGradient></defs>
                <XAxis {...eixoX} />
                <YAxis domain={['auto', 'auto']} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} width={36} />
                <Tooltip formatter={(v: number) => [`${fmt(v)}/100mil`, 'Taxa']} contentStyle={tip} />
                <Area type="monotone" dataKey="taxa" stroke={COR_MAT} strokeWidth={2} fill="url(#gMatCE)" dot={{ fill: COR_MAT, r: 5, strokeWidth: 2, stroke: '#fff' }}
                  label={rotuloLinha(m.porAno, (idx, v) => [`${fmt(v)}/100mil`, `${m.porAno[idx]?.obitos} óbitos`])} />
              </AreaChart>
            ) : aba === 'infantil' && i ? (
              <BarChart data={i.porAno} margin={{ top: 56, right: 16, left: -10, bottom: 0 }} barGap={4} barCategoryGap="30%">
                <XAxis dataKey="ano" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v: number, name: string) => [`${fmt(v)}/1mil`, name === 'taxaTotais' ? 'Óbitos totais' : 'Causas evitáveis']} contentStyle={tip} />
                {([['taxaTotais', 'obitosTotais', COR_TOTAIS], ['taxaEvitaveis', 'obitosEvitaveis', COR_EVIT]] as const).map(([tk, ok, cor]) => (
                  <Bar key={tk} dataKey={tk} fill={cor} radius={[2, 2, 0, 0]}>
                    <LabelList content={(p) => {
                      const { x = 0, y = 0, width = 0, index = 0 } = p as { x: number; y: number; width: number; index: number }
                      const d = i.porAno[index]
                      if (!d) return null
                      const cx = x + width / 2
                      return <text x={cx} y={y - 30} textAnchor="middle" fontSize={12} fontWeight={600} fill={cor}>{fmt(d[tk])}/1mil<tspan x={cx} dy={13} fontWeight={400} fill="#94a3b8">{d[ok]} óbitos</tspan></text>
                    }} />
                  </Bar>
                ))}
              </BarChart>
            ) : <AreaChart data={[]} />}
          </ResponsiveContainer>
        </div>
        <CardRodape>{fonte}</CardRodape>
        <CardNota texto={nota} />
        <CardFloatBtn navContext={NAV} title={titulo} />
      </div>
    </div>
  )
}
