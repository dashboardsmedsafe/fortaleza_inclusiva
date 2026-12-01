'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Baby, Building2, Calendar, HeartHandshake, Laptop, Check, ChevronDown, Compass, GraduationCap, MapPin, Route, Search, UserRound, X, type LucideIcon } from 'lucide-react'

export interface SelectOption { value: string; label: string }

function norm(s: string) {
  return (s || '').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '')
}

// Ícone + cor (cores do logo PPi) antes do rótulo, por nome do filtro; rótulo sem mapeamento fica sem ícone.
const ICONE_FILTRO: Record<string, [LucideIcon, string]> = {
  localizacao: [Building2, '#10956D'], gre: [MapPin, '#F7B71B'], territorio: [MapPin, '#F26B00'], regiao: [MapPin, '#F26B00'], cidade: [MapPin, '#ED4DA3'],
  'ano | mes': [Calendar, '#9D4CB3'], de: [Calendar, '#9D4CB3'], ate: [Calendar, '#9D4CB3'], perfil: [UserRound, '#10956D'],
  abrangencia: [Compass, '#F7B71B'], 'tipo de percurso': [Route, '#F26B00'], percurso: [Route, '#ED4DA3'],
  'idade (anos)': [Baby, '#F7B71B'], sistema: [Laptop, '#F26B00'], 'tem visitadora?': [HeartHandshake, '#ED4DA3'], 'crianca feliz?': [HeartHandshake, '#10956D'],
  formacao: [GraduationCap, '#9D4CB3'], unidade: [Building2, '#10956D'],
}

interface Props {
  label: string
  value: string
  options: SelectOption[]
  placeholder?: string
  onChange: (value: string) => void
  /** Tamanho da fonte das opções na lista aberta — default 12 (tamanho
   *  compacto dos filtros de header). Telas fora do header, tipo o login do
   *  Painel Cidades - Educação, pedem algo mais legível. */
  optionFontSize?: number
  /** Largura mínima do gatilho — default 160 (pensado pra listas longas tipo
   *  Território/Cidade). Filtros Sim/Não cabem bem menores. */
  minWidth?: number
  /** Largura máxima do gatilho — sem default (cresce livre). Usar em filtro
   *  cujo texto selecionado pode ser bem comprido (ex.: Perfil, Evento no
   *  PPAIC) pra não sobrepor o resto do header; o texto que não couber vira
   *  "…" (truncate). */
  maxWidth?: number
  /** Largura máxima da janela de opções aberta — default 480. Subir só pra listas de nomes muito longos (ex.: Formação no PPAIC); acima de 480 as opções quebram linha em vez de rolar na horizontal. */
  dropMaxWidth?: number
  /** Tamanho do gatilho — 'sm' (default) é o compacto dos filtros de header;
   *  'lg' bate com o tamanho do input de senha (ex. login do Painel Cidades). */
  size?: 'sm' | 'lg'
  /** Travado: mostra o valor mas não abre nem limpa (ex.: Abrangência fixada pelo filtro de Cidade/GRE no PPAIC). */
  disabled?: boolean
  /** Sempre há 1 valor escolhido: sem o X de limpar e sem a opção "Todos" na lista. */
  obrigatorio?: boolean
  /** Seleção múltipla: `value` é a lista separada por vírgula ("0,3,5", na ordem de `options`; '' = nada marcado) e a janela
   *  não fecha ao marcar. Gatilho mostra os rótulos marcados juntos — rótulos curtos, senão corta com "…". */
  multiple?: boolean
}

/**
 * Largura do gatilho (filtro de header 'sm' com label, regra 2026-09-29) = a MAIOR entre o título do filtro e o espaço
 * pro texto padrão ("Todos"/placeholder + padding + seta) — esse texto é o piso, então título curto ("De", "Cidade") não
 * espreme o gatilho. Valor escolhido maior que isso corta com "…". A janela de opções NÃO muda: continua largura do
 * conteúdo (max-content, 160–480px), ancorada à esquerda/direita.
 */

/* Dropdown com campo de busca (combobox), tema escuro p/ o header. */
export default function SearchSelect({ label, value, options, placeholder = 'Todos', onChange, optionFontSize = 12, minWidth = 160, maxWidth, dropMaxWidth = 480, size = 'sm', disabled = false, multiple = false, obrigatorio = false }: Props) {
  const [open, setOpen] = useState(false)
  // dropMaxWidth alargado = lista de nomes longos: quebra linha em vez de rolar na horizontal
  const quebra = dropMaxWidth > 480 ? 'whitespace-normal' : 'whitespace-nowrap'
  const [alignRight, setAlignRight] = useState(false)
  const [q, setQ] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const marcados = multiple && value ? value.split(',') : []
  const selectedLabel = multiple
    ? (marcados.length ? options.filter(o => marcados.includes(o.value)).map(o => o.label).join(', ') : placeholder)
    : options.find(o => o.value === value)?.label ?? placeholder
  // sem label (ex.: filtros do chat, que usam só o placeholder) ou tamanho 'lg' (login): mantém o comportamento antigo
  const larguraDoTitulo = size === 'sm' && !!label
  const ic = label ? ICONE_FILTRO[norm(label)] : undefined
  const icone = ic && { Icon: ic[0], cor: ic[1] }

  const filtered = useMemo(() => {
    const nq = norm(q)
    return nq ? options.filter(o => norm(o.label).includes(nq)) : options
  }, [q, options])

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  useEffect(() => {
    if (!open) return
    const t = setTimeout(() => inputRef.current?.focus(), 0)
    return () => clearTimeout(t)
  }, [open])

  const pick = (v: string) => { onChange(v); setOpen(false) }
  const toggle = (v: string) => onChange(options.map(o => o.value).filter(x => (x === v ? !marcados.includes(v) : marcados.includes(x))).join(','))
  const ativo = (v: string) => (multiple ? marcados.includes(v) : v === value)

  return (
    <div ref={rootRef} className="flex flex-col gap-0.5 relative" style={larguraDoTitulo ? { width: 'fit-content' } : { minWidth, maxWidth }}>
      {larguraDoTitulo ? (
        <div className="text-center" style={value ? { padding: '0 30px' } : undefined}>
          {/* com valor escolhido: +30px de cada lado sobre a largura que o filtro já tem (o valor precisa de espaço); o padding deste bloco entra na largura da raiz */}
          {/* padding lateral de 4px: o gatilho fica 4px maior de cada lado que o texto do título */}
          <span style={{ fontSize: 12, letterSpacing: '0.14em', padding: '0 4px' }} className="font-bold uppercase text-slate-400 inline-flex items-center gap-1">
            {icone && <icone.Icon className="w-3.5 h-3.5 shrink-0" />}{label}
          </span>
          {/* mesmo miolo do gatilho (padding 10+10, texto, gap 8, seta 14) + borda 2 + folga 2 (sem folga o texto corta com "…"), invisível e sem altura: só empurra a largura mínima */}
          <span aria-hidden className="block overflow-hidden whitespace-nowrap" style={{ height: 0, visibility: 'hidden', padding: '0 10px', fontSize: 12, fontWeight: 600 }}>
            {placeholder}<span className="inline-block" style={{ width: 26 }} />
          </span>
        </div>
      ) : (
        <span style={{ fontSize: 12, letterSpacing: '0.14em' }} className="font-bold uppercase text-slate-400">{label}</span>
      )}

      <button
        type="button"
        disabled={disabled}
        title={value ? selectedLabel : undefined} /* tooltip nativo com o nome completo do valor escolhido (o texto do card pode estar cortado com …) */
        onClick={() => {
          // painel pode crescer até 480px (nomes longos não quebram linha) —
          // se o gatilho estiver na metade direita da tela, ancora pela
          // direita, senão o painel cresce pra fora da viewport e o
          // navegador rola a página inteira pra mostrar (achado real: filtro
          // "Sistema", último da fileira, empurrando tudo pra esquerda).
          if (!open) {
            const rect = rootRef.current?.getBoundingClientRect()
            setAlignRight(!!rect && rect.left > window.innerWidth / 2)
            setQ('') // abriu: a busca começa vazia
          }
          setOpen(o => !o)
        }}
        style={size === 'lg'
          ? { fontSize: 15, fontWeight: 400, padding: '10px 16px', height: 'auto' }
          : {
              fontSize: 12, fontWeight: value ? 700 : 600, padding: '5px 10px', height: 30, ...(larguraDoTitulo ? { width: 0, minWidth: '100%' } : null),
              // marcante (2026-10-29): branco + borda azul-acinzentada suave; com filtro aplicado vira verde (dá pra ver de relance quais filtros estão ativos)
              borderWidth: 1, borderColor: value ? '#10956D' : '#A9B8D3', background: value ? '#ECFDF5' : '#fff', boxShadow: '0 1px 2px rgba(27,58,107,.08)',
            }
        }
        className={`flex items-center justify-between gap-2 w-full border border-border bg-surface transition-colors ${disabled ? 'cursor-not-allowed opacity-70' : 'hover:border-accent/40'} ${size === 'lg' ? 'rounded-[6px]' : 'rounded-lg'}`}
      >
        <span className="truncate min-w-0" style={{ color: value ? (size === 'lg' ? '#1B3A6B' : '#0B6B4F') : '#94A3B8' }}>{selectedLabel}</span>
        <span className="flex items-center gap-1 shrink-0 text-slate-400">
          {value && !disabled && !obrigatorio && (
            <X className="w-3.5 h-3.5 hover:text-red-500"
              onClick={e => { e.stopPropagation(); pick('') }} />
          )}
          {!disabled && <ChevronDown className="w-3.5 h-3.5" />}
        </span>
      </button>

      {open && (
        <div
          className={`absolute z-50 top-full mt-1 rounded-lg shadow-elev-3 overflow-hidden ${alignRight ? 'right-0' : 'left-0'}`}
          style={{ background: '#fff', border: '1px solid #E2E8F0', width: 'max-content', minWidth: 160, maxWidth: dropMaxWidth }}
        >
          <div className="flex items-center gap-1.5 px-2 py-1.5 mx-2 mt-1.5 mb-1 rounded-lg bg-gray-100">
            <Search className="w-3.5 h-3.5 text-gray-400 shrink-0" />
            <input
              ref={inputRef}
              value={q}
              onChange={e => setQ(e.target.value)}
              placeholder="Pesquisar…"
              style={{ fontSize: optionFontSize, color: '#0D1F3C' }}
              className="w-full outline-none focus-visible:outline-none bg-transparent"
            />
          </div>
          <div className="overflow-auto" style={{ maxHeight: 240 }}>
            {value && !obrigatorio && (
              <button
                type="button"
                onClick={() => pick('')}
                className={`w-full text-left px-3 py-1.5 hover:bg-gray-100 ${quebra}`}
                style={{ fontSize: optionFontSize, color: '#475569', fontWeight: 500 }}
              >
                {placeholder}
              </button>
            )}
            {filtered.map(o => (
              <button
                key={o.value}
                type="button"
                onClick={() => (multiple ? toggle(o.value) : pick(o.value))}
                className={`w-full text-left px-3 py-1.5 hover:bg-gray-100 ${multiple ? 'flex items-center gap-2' : ''} ${quebra}`}
                style={{ fontSize: optionFontSize, color: ativo(o.value) ? '#1B3A6B' : '#334155', fontWeight: ativo(o.value) ? 700 : 500 }}
              >
                {multiple && (
                  <span
                    aria-hidden
                    className="shrink-0 flex items-center justify-center rounded-[3px] border"
                    style={{ width: 14, height: 14, borderColor: ativo(o.value) ? '#1B3A6B' : '#94A3B8', background: ativo(o.value) ? '#1B3A6B' : '#fff' }}
                  >
                    {ativo(o.value) && <Check className="text-white" style={{ width: 10, height: 10 }} strokeWidth={3} />}
                  </span>
                )}
                {o.label}
              </button>
            ))}
            {filtered.length === 0 && (
              <div className="px-3 py-3 text-center text-gray-400" style={{ fontSize: 12 }}>Nenhum resultado encontrado</div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
