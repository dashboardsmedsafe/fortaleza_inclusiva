'use client'

import { useEffect, useState } from 'react'
import { Eye, EyeOff, Loader2, ArrowRight, Sparkles, BarChart3, MapPin } from 'lucide-react'
import Image from 'next/image'
import logo from '@/logo-ppi.svg'
import { supabase } from '@/lib/supabase'
import PiauiGraphMap from './PiauiGraphMap'
import SearchSelect from './SearchSelect'

interface Props {
  onAuth: () => void
  /** Login do ppi-cidades: cidade + senha (/api/publico-educacao-login) no lugar de e-mail + senha. */
  porCidade?: boolean
  /** `pacto`: mesma tela de login com a identidade do Painel Pacto (logo, paleta do logo, textos). O login em si (Supabase) é o mesmo. */
  tema?: 'pacto'
}

// ?painel=ppi só vale em dev (localhost); em produção a tabela vem do hostname — ver tabelaSenhas na rota.
const LOGIN_CIDADE_URL = '/api/publico-educacao-login?painel=ppi'

const EASE = 'ease-[cubic-bezier(0.32,0.72,0,1)]'

const NOISE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")"

// Mesma paleta do logo (mãos coloridas) — reaproveitada de PiauiGraphMap.tsx (DOT_COLORS).
const LOGO_COLORS = ['#10956d', '#f0a92e', '#9d4cb3', '#ed4da3', '#1f7a8c']
// Itens da lista do painel de marca na variante /pacto.
const FEATURES_PACTO = [
  { icon: MapPin, label: 'Crianças, gestantes e famílias em um só painel', color: '#AFCE6D' },
  { icon: BarChart3, label: 'Saúde, educação e assistência social, município a município', color: '#F4A94E' },
  { icon: Sparkles, label: 'Programa de Desnutrição e Carretinha com dados do dia', color: '#EF817D' },
]
// Paleta do logo do Pacto (verde, laranja, coral) para o título da variante /pacto.
const PACTO_CORES = ['#AFCE6D', '#F4A94E', '#EF817D']

const FEATURES = [
  { icon: MapPin, label: 'Dados dos 224 municípios do Piauí', color: '#2DBE7A' },
  { icon: BarChart3, label: 'Indicadores da primeira infância em tempo real', color: '#EC7A2D' },
  { icon: Sparkles, label: 'Relatórios e análises gerados por IA', color: '#C92A8F' },
]

export default function AuthPage({ onAuth, porCidade, tema }: Props) {
  const pacto = tema === 'pacto'
  useEffect(() => {
    if (!pacto || document.getElementById('fonte-pacto')) return
    const l = document.createElement('link'); l.id = 'fonte-pacto'; l.rel = 'stylesheet'
    l.href = 'https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&family=Nunito:wght@400;600;700;800&display=swap'
    document.head.appendChild(l)
  }, [pacto])
  const [cidades, setCidades] = useState<{ id: number; nome: string }[]>([])
  const [cidadeId, setCidadeId] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!porCidade) return
    Promise.all([
      fetch('/api/filtros').then(r => r.ok ? r.json() : null),
      fetch(LOGIN_CIDADE_URL).then(r => r.ok ? r.json() : null),
    ]).then(([filtros, login]) => {
      if (!filtros || !login) return
      const comSenha = new Set<number>(login.cidadeIds)
      setCidades((filtros.cidades as { id: number; nome: string }[]).filter(c => comSenha.has(c.id)))
    }).catch(() => {})
  }, [porCidade])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      if (porCidade) {
        if (!cidadeId) throw new Error('Selecione a cidade.')
        const res = await fetch(LOGIN_CIDADE_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cidadeId: Number(cidadeId), senha: password }),
        })
        const json = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(json.error ?? 'Não foi possível entrar.')
        onAuth()
        return
      }
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      onAuth()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro desconhecido'
      if (msg.includes('Invalid login credentials')) setError('E-mail ou senha incorretos.')
      else setError(msg)
    } finally {
      setLoading(false)
    }
  }

  const inputClass = pacto
    ? `w-full rounded-full bg-[#FAF8F3] px-5 py-3 text-[16px] text-slate-800 placeholder-slate-400 ring-1 ring-[#EFEAE0] transition-all duration-300 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#5282C2]/60`
    : `w-full rounded-[6px] bg-surface/60 px-4 py-3 text-[16px] text-slate-800 placeholder-slate-400 ring-1 ring-navy/10 transition-all duration-300 ${EASE} focus:outline-none focus:bg-white focus:ring-2 focus:ring-accent/50 focus:shadow-[0_8px_24px_-12px_rgba(45,190,122,0.35)]`

  return (
    <div className="min-h-full flex" style={{ zoom: 0.9 }}>
      {pacto && <div className="fixed bottom-0 inset-x-0 z-10 flex h-[7px]">{['#5282C2', '#F4A94E', '#AFCE6D', '#EF817D', '#5282C2'].map((c, i) => <i key={i} className="flex-1" style={{ background: c }} />)}</div>}
      {/* ── Painel de marca (esquerda) ─────────────────────────────── */}
      <aside className={`relative hidden lg:flex lg:w-[46%] xl:w-1/2 flex-col overflow-hidden pl-10 pr-16 py-12 xl:pl-14 xl:pr-24 xl:py-16 ${pacto ? '' : 'bg-[#0f2647]'}`} style={pacto ? { background: 'linear-gradient(160deg,#27487D,#5282C2 60%,#7FA6D9)' } : undefined}>
        {/* Mesh gradient */}
        <div aria-hidden className="absolute inset-0">
          <div className={`aura absolute -top-40 -left-40 h-[36rem] w-[36rem] rounded-full blur-[130px] ${pacto ? '' : 'bg-accent/25'}`} style={pacto ? { background: 'rgba(244,169,78,.30)' } : undefined} />
          <div className={`aura absolute -bottom-32 -right-24 h-[30rem] w-[30rem] rounded-full blur-[120px] ${pacto ? '' : 'bg-pink/15'}`} style={{ animationDelay: '-3s', ...(pacto ? { background: 'rgba(239,129,125,.28)' } : {}) }} />
          <div className="absolute top-1/3 left-1/2 h-[22rem] w-[22rem] rounded-full bg-navy-light/50 blur-[100px]" />
          {pacto && <div className="pointer-events-none absolute -left-24 -bottom-32 h-[28rem] w-[28rem] rounded-full" style={{ background: 'rgba(0,0,0,.12)' }} />}
          {pacto && <div className="pointer-events-none absolute -right-20 -top-20 h-[20rem] w-[20rem] rounded-full" style={{ background: 'rgba(255,255,255,.08)' }} />}
          {/* Grade de dados sutil — mais evidente no topo, some em fade pro fundo */}
          {!pacto && <div
            className="absolute inset-0 opacity-[0.55]"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)',
              backgroundSize: '52px 52px',
              maskImage: 'linear-gradient(to bottom, black 0%, black 15%, transparent 42%)',
              WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 15%, transparent 42%)',
            }}
          />}
          {/* Film grain */}
          {!pacto && <div className="pointer-events-none absolute inset-0 opacity-[0.04]" style={{ backgroundImage: NOISE }} />}

          {/* Mapa do Piauí em grafo — canto inferior direito */}
          {!pacto && <PiauiGraphMap className="pointer-events-none absolute -bottom-10 -right-16 origin-bottom-right scale-125 opacity-90" />}
        </div>

        {/* Headline */}
        <div className="relative max-w-2xl mt-28 xl:mt-[8.5rem]">
          <span
            className={`reveal inline-flex items-center gap-2 px-3 py-1 text-sm font-extrabold uppercase tracking-[0.22em] ${pacto ? 'rounded-full bg-white/15 text-white ring-1 ring-white/25' : 'rounded-md bg-white/10 text-accent ring-1 ring-white/15 font-medium'}`}
            style={{ ['--i' as string]: 1 }}
          >
            <span className={`h-1 w-1 rounded-full ${pacto ? 'bg-[#F4A94E]' : 'bg-accent'}`} />
            {pacto ? 'Painel Pacto · Governo do Piauí' : 'Plataforma oficial · Governo do Piauí'}
          </span>
          <h1
            className="reveal mt-7 text-[50px] xl:text-[62px] font-bold leading-[1.05] tracking-tight text-white"
            style={{ ['--i' as string]: 2, ...(pacto ? { fontFamily: "'Baloo 2', sans-serif", fontWeight: 800, letterSpacing: '-0.02em' } : {}) }}
          >
            {pacto ? 'Pacto pelas' : 'Inteligência de dados para a'}{' '}
            {(pacto ? 'crianças do Piauí' : 'primeira infância').split('').map((ch, i) => (
              <span key={i} style={ch === ' ' ? undefined : { color: (pacto ? PACTO_CORES : LOGO_COLORS)[i % (pacto ? PACTO_CORES : LOGO_COLORS).length] }}>
                {ch}
              </span>
            ))}.
          </h1>
          <p className="reveal mt-6 max-w-md text-xl leading-relaxed text-white/55" style={{ ['--i' as string]: 3 }}>
            {pacto
              ? 'Os indicadores do Pacto pelas Crianças do Piauí — saúde, educação, assistência social e as ações do território — num só painel.'
              : 'Saúde, educação e assistência social integradas com inteligência artificial — do indicador municipal ao relatório executivo, em segundos.'}
          </p>
        </div>

        {/* Features */}
        <div className="relative mt-10">
          <ul className="space-y-4">
            {(pacto ? FEATURES_PACTO : FEATURES).map(({ icon: Icon, label, color }, i) => (
              <li
                key={label}
                className="reveal flex items-center gap-3.5 text-base text-white/70"
                style={{ ['--i' as string]: 4 + i }}
              >
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-full"
                  style={{ background: `${pacto ? PACTO_CORES[i % PACTO_CORES.length] : color}33`, boxShadow: `inset 0 0 0 1px ${pacto ? PACTO_CORES[i % PACTO_CORES.length] : color}55` }}
                >
                  <Icon className="h-4 w-4" style={{ color: pacto ? '#fff' : color }} strokeWidth={1.5} />
                </span>
                {label}
              </li>
            ))}
          </ul>
        </div>

        {/* Rodapé — fixo perto do fundo do painel */}
        <p className="reveal relative mt-auto text-sm uppercase tracking-[0.18em] text-white/30" style={{ ['--i' as string]: 7 }}>
          {pacto ? 'Pacto pelas Crianças do Piauí' : 'Piauí Primeira Infância · PPI'}
        </p>
      </aside>

      {/* ── Formulário (direita) ───────────────────────────────────── */}
      <main className="relative flex flex-1 items-center justify-center px-4 py-10 sm:px-8 lg:py-16" style={pacto ? { background: '#FAF8F3', fontFamily: "'Nunito', 'Roboto', sans-serif" } : undefined}>
        <div className="w-full max-w-lg">
          {/* Logo — acima do card de login */}
          <div className="reveal mb-10 flex justify-center" style={{ ['--i' as string]: 0 }}>
            {pacto
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src="/pacto-logo.svg" alt="Pacto pelas Crianças do Piauí" style={{ height: 120 }} />
              : <Image src={logo} alt="Piauí Primeira Infância" height={135} priority />}
          </div>

          {/* Card double-bezel */}
          <div className="reveal" style={{ ['--i' as string]: 1 }}>
            <div className={pacto ? 'rounded-[20px] bg-white shadow-[0_10px_24px_rgba(20,35,60,.09)]' : 'rounded-[1.375rem] bg-navy/[0.04] p-2 ring-1 ring-navy/10 shadow-elev-3'}>
              <div className={pacto ? 'px-8 py-10 sm:px-10 sm:py-12' : 'rounded-[calc(1.375rem-0.5rem)] bg-white/95 frost px-8 py-10 ring-1 ring-navy/5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.95)] sm:px-10 sm:py-12'}>
                <h2 className="text-[26px] font-bold tracking-tight text-slate-900" style={pacto ? { fontFamily: "'Baloo 2', sans-serif", fontWeight: 800 } : undefined}>
                  Bem-vindo de volta
                </h2>
                <p className="mt-1.5 text-[16px] text-slate-500">
                  {pacto ? 'Acesse o Painel Pacto.' : porCidade ? 'Acesse o painel de indicadores do seu município.' : 'Acesse o painel de indicadores do estado.'}
                </p>

                <form onSubmit={handleSubmit} className="mt-8 space-y-5">
                  {porCidade ? (
                    <SearchSelect
                      label="Cidade"
                      value={cidadeId}
                      placeholder="Selecione..."
                      options={cidades.map(c => ({ value: String(c.id), label: c.nome }))}
                      onChange={setCidadeId}
                      optionFontSize={14}
                      size="lg"
                    />
                  ) : (
                  <div>
                    <label className="mb-2 block text-[14px] font-semibold uppercase tracking-[0.14em] text-navy/60">
                      E-mail
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="seu@email.com"
                      required
                      className={inputClass}
                    />
                  </div>
                  )}

                  <div>
                    <label className="mb-2 block text-[14px] font-semibold uppercase tracking-[0.14em] text-navy/60">
                      Senha
                    </label>
                    <div className="relative">
                      <input
                        type={showPass ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        minLength={6}
                        className={`${inputClass} pr-12`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass((v) => !v)}
                        aria-label={showPass ? 'Ocultar senha' : 'Mostrar senha'}
                        className={`absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition-all duration-300 ${EASE} hover:bg-navy/5 hover:text-slate-700`}
                      >
                        {showPass
                          ? <EyeOff className="h-4 w-4" strokeWidth={1.5} />
                          : <Eye className="h-4 w-4" strokeWidth={1.5} />}
                      </button>
                    </div>
                  </div>

                  {error && (
                    <p className="rounded-[6px] bg-red-50 px-4 py-2.5 text-[14px] leading-relaxed text-red-600 ring-1 ring-red-200/80">
                      {error}
                    </p>
                  )}

                  {/* CTA — pílula com ícone aninhado */}
                  <button
                    type="submit"
                    disabled={loading}
                    className={`group flex w-full items-center justify-between rounded-full ${pacto ? 'bg-[#5282C2]' : 'bg-navy'} py-1.5 pl-7 pr-1.5 text-white transition-all duration-500 ${EASE} ${pacto ? 'hover:bg-[#27487D]' : 'hover:bg-navy-light'} hover:shadow-elev-2 active:scale-[0.98] disabled:opacity-60 disabled:active:scale-100`}
                  >
                    <span className="text-[16px] font-semibold tracking-wide">
                      {pacto ? 'Entrar no painel' : 'Entrar na plataforma'}
                    </span>
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/20 transition-transform duration-500 ${EASE} group-hover:-translate-y-px group-hover:translate-x-0.5 group-hover:scale-105`}
                    >
                      {loading
                        ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                        : <ArrowRight className="h-4 w-4" strokeWidth={1.75} />}
                    </span>
                  </button>

                  <p className="pt-1 text-center text-[14px] leading-relaxed text-slate-400">
                    {porCidade
                      ? 'Use a senha enviada à sua cidade. Em caso de dúvida, fale com a coordenação do PPI.'
                      : 'O acesso é gerenciado internamente. Solicite sua conta ao administrador da plataforma.'}
                  </p>
                </form>
              </div>
            </div>
          </div>

          <p className="reveal mt-8 text-center text-xs uppercase tracking-[0.16em] text-slate-400" style={{ ['--i' as string]: 2 }}>
            {pacto ? 'Pacto pelas Crianças do Piauí' : 'Saúde, educação e assistência social · Piauí'}
          </p>
        </div>
      </main>
    </div>
  )
}
