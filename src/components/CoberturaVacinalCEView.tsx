'use client'


import { useState } from 'react'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import { useCeMetrics } from '@/lib/useCeMetrics'
import { Skeleton } from './Skeleton'
import CountUp from '@/components/CountUp'
import CardFloatBtn from '@/components/CardFloatBtn'
import CardRodape from './CardRodape'
import CardNota from '@/components/CardNota'

interface Metrics {
  anoRecente: number
  vacinas: Record<string, number>
  trend: { ano: number; cobertura: number }[]
}

const COR_VERDE = '#1B7A4B'
const COR_LARANJA = '#E86F3A'
const THRESHOLD = 80

const GRUPOS_VACINA: { titulo: string; chaves: string[] }[] = [
  {
    titulo: 'Ao Nascer',
    chaves: ['BCG', 'Hepatite B (< 30 Dias)', 'Hepatite B (<30 Dias)', 'Hepatite B (30 Dias)'],
  },
  {
    titulo: 'Menores de 1 Ano de Idade',
    chaves: [
      'Pneumo 10', 'Polio Injetável (VIP)', 'Polio Oral Bivalente', 'Febre Amarela',
      'Rotavírus', 'Rotavirus', 'Penta (DTP/HepB/Hib)', 'Pentavalente', 'Meningo C',
      'DTP', 'Poliomielite',
    ],
  },
  {
    titulo: '1 Ano de Idade',
    chaves: [
      'Varicela', 'Hepatite A Infantil', 'Tríplice Viral', 'Triplice Viral',
      'Pneumo 10 (1° Reforço)', 'Pneumo 10 (1o Reforço)',
      'DTP (1° Reforço)', 'Meningo C (Reforço)', 'Meningo C (1° Reforço)',
    ],
  },
]

function classificarVacinas(vacinas: Record<string, number>) {
  const grupos: { titulo: string; items: [string, number][] }[] = GRUPOS_VACINA.map((g) => ({ titulo: g.titulo, items: [] }))
  const usadas = new Set<string>()

  for (const grupo of grupos) {
    const def = GRUPOS_VACINA.find((g) => g.titulo === grupo.titulo)!
    for (const [nome, pct] of Object.entries(vacinas)) {
      if (usadas.has(nome)) continue
      const match = def.chaves.some((chave) => nome.toLowerCase().includes(chave.toLowerCase()))
      if (match) {
        grupo.items.push([nome, pct])
        usadas.add(nome)
      }
    }
    grupo.items.sort(([a], [b]) => a.localeCompare(b))
  }

  const restantes = Object.entries(vacinas).filter(([nome]) => !usadas.has(nome)).sort(([a], [b]) => a.localeCompare(b))
  if (restantes.length) grupos.push({ titulo: 'Outras Vacinas', items: restantes })

  return grupos.filter((g) => g.items.length > 0)
}

function corCard(pct: number) {
  return pct >= THRESHOLD ? COR_VERDE : COR_LARANJA
}

function fmtPct(n: number) {
  return n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%'
}


const NAV = { page: 'Painel - Fortaleza Inclusiva', tab: 'Cobertura Vacinal' }
const FONTE = 'Fonte: Rede Nacional de Dados em Saúde (RNDS)'

function VacinaCard({ label, pct, ativo, onSelect }: { label: string; pct: number | undefined; ativo: boolean; onSelect: () => void }) {
  return (
    <div
      className="kpi-grad group relative px-4 pt-[5px] pb-2 flex flex-col justify-between min-h-[60px] gap-[2px] cursor-pointer hover:brightness-110 transition"
      style={{ background: corCard(pct ?? 0), outline: ativo ? '1px solid #fff' : 'none', outlineOffset: ativo ? -1 : 0 }}
      role="button" tabIndex={0} aria-pressed={ativo} onClick={onSelect}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect() } }}
    >
      <p className="text-[11px] text-white/80 font-medium leading-snug pb-1 border-b border-white/20">{label}</p>
      <p className="text-2xl font-bold text-white"><CountUp>{pct !== undefined ? fmtPct(pct) : '—'}</CountUp></p>
    </div>
  )
}

export default function CoberturaVacinalCEView({ cidade, active = true, forceOnMount = false }: { cidade: string | null; active?: boolean; forceOnMount?: boolean }) {
  const [vacina, setVacina] = useState('')
  const params = new URLSearchParams()
  if (vacina) params.set('vacina', vacina)
  if (cidade) params.set('cidade', cidade)
  const { data, loading } = useCeMetrics<Metrics>(`/api/ce-cobertura-vacinal-metrics?${params}`, active, forceOnMount)

  if (loading && !data) return <div className="flex-1 flex flex-col gap-[10px] p-[10px]"><Skeleton className="h-[300px]" /><Skeleton className="flex-1" /></div>
  if (!data) return <div className="flex-1 flex items-center justify-center text-sm text-slate-400">Erro ao carregar dados</div>

  const nomes = Object.keys(data.vacinas).sort()
  const sel = vacina || nomes[0] || ''
  const cob = data.trend.map((d) => d.cobertura)
  const yMin = cob.length ? Math.floor(Math.min(...cob) / 5) * 5 - 5 : 75
  const yMax = cob.length ? Math.ceil(Math.max(...cob) / 5) * 5 + 5 : 110

  return (
    <div className="flex-1 grid grid-rows-[minmax(0,1fr)] grid-cols-[minmax(0,1fr)_minmax(0,1fr)] min-h-0 px-[10px] pb-[10px] pt-[10px] gap-[10px]">
      <div className="relative group bg-card border border-border rounded-[6px] pt-2 px-4 pb-2 flex flex-col gap-1.5 overflow-hidden min-h-0">
        <div className="mb-1 pb-2 border-b border-border pr-5"><p className="chart-title">Quadro de Cobertura Vacinal | {data.anoRecente}</p></div>
        {classificarVacinas(data.vacinas).map((g) => (
          <div key={g.titulo}>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">{g.titulo}</p>
            <div className="grid grid-cols-3 gap-px rounded-[6px] overflow-hidden shadow-sm">
              {g.items.map(([v, pct]) => <VacinaCard key={v} label={v} pct={pct} ativo={v === sel} onSelect={() => setVacina(v)} />)}
            </div>
          </div>
        ))}
        <CardRodape>{FONTE}</CardRodape>
        <CardNota texto={`Cobertura vacinal do ano mais recente por vacina (RNDS). Verde: ${THRESHOLD}% ou mais; laranja: abaixo. Clique numa vacina para ver a evolução anual.`} />
        <CardFloatBtn navContext={NAV} title="Quadro de Cobertura Vacinal" />
      </div>

      <div className="relative group bg-card border border-border rounded-[6px] pt-2 px-4 pb-4 flex flex-col overflow-hidden min-h-0">
        <div className="mb-2 pb-2 border-b border-border pr-5 flex items-center justify-between gap-3">
          <p className="chart-title">Cobertura Vacinal Anual | {sel}</p>
          <select value={sel} onChange={(e) => setVacina(e.target.value)} className="mr-[18px] max-w-[240px] text-xs border border-border rounded-md px-2 py-1 bg-white text-slate-600">
            {nomes.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </div>
        <div className="flex-1 min-h-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.trend} margin={{ top: 40, right: 80, left: 10, bottom: 0 }}>
              <defs>
                <linearGradient id="gradVacinaCE" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={COR_LARANJA} stopOpacity={0.7} />
                  <stop offset="95%" stopColor={COR_LARANJA} stopOpacity={0.1} />
                </linearGradient>
              </defs>
              <XAxis dataKey="ano" height={20} tickMargin={2} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis domain={[yMin, yMax]} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}%`} width={42} />
              <ReferenceLine y={95} stroke="#94a3b8" strokeDasharray="4 2" label={{ value: 'meta 95%', position: 'insideTopLeft', fontSize: 12, fill: '#94a3b8' }} />
              <Tooltip formatter={(v: number) => [fmtPct(v), sel]} contentStyle={{ fontSize: 12, borderRadius: 6, border: '1px solid #e2e8f0' }} />
              <Area type="monotone" dataKey="cobertura" stroke={COR_LARANJA} strokeWidth={2} fill="url(#gradVacinaCE)" dot={{ fill: COR_LARANJA, r: 5, strokeWidth: 2, stroke: '#fff' }}
                label={({ key, x = 0, y = 0, value = 0, index = 0 }: { key?: string; x?: number; y?: number; value?: number; index?: number }) => {
                  const first = index === 0, last = index === data.trend.length - 1
                  const anchor = first ? 'start' : last ? 'end' : 'middle'
                  const lx = first ? x + 6 : last ? x - 6 : x
                  return <text key={key} x={lx} y={y - 12} textAnchor={anchor} fill="#1e293b" fontSize={12} fontWeight={600}>{fmtPct(value)}</text>
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <CardRodape>{FONTE}</CardRodape>
        <CardNota texto="Evolução anual da cobertura da vacina escolhida. A linha tracejada marca a meta de 95%." />
        <CardFloatBtn navContext={NAV} title={`Cobertura Vacinal Anual | ${sel}`} />
      </div>
    </div>
  )
}
