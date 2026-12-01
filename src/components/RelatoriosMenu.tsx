'use client'

import { Fragment, useEffect, useRef, useState } from 'react'
import { MonitorPlay, Presentation, FileText, BookOpen, ChevronDown, Archive, Pencil, X, UsersRound } from 'lucide-react'
import { CAPA_PACTOS_BTN, CAPA_PI_BTN } from '@/lib/capaButtonStyle'
import { useCardActionsOpcional } from '@/lib/cardActionsContext'
import AcessoRelatorioModal from './AcessoRelatorioModal'

/**
 * Menu único "Relatórios" (Ideia A de Admin › Testes UI): documentos em linhas, agrupados por
 * área, formatos em COLUNAS alinhadas (um formato = uma coluna; mais de um botão do mesmo formato na linha vira grupo segmentado). O modelo (Pacto | Primeira Infância) é a única divisão fixa:
 * cada aba mostra só os chips cuja ferramenta (`tool` / `tool-pi`, ver tool-access.ts) o usuário tem.
 * Padrão documentado em docs/ui-core/UI_PATTERNS.md.
 */

export type FmtRel = 'aovivo' | 'pptx' | 'pdf' | 'editavel' | 'revista' | 'zip' | 'zipt' | 'zipc'
export type ModeloRel = 'pactos' | 'pi'

export interface RelAcao {
  fmt: FmtRel
  /** texto do botão no lugar do nome do formato (ex.: "PDF · 30 dias" — vários botões do mesmo formato na mesma linha) */
  rotulo?: string
  /** ferramenta da versão Pacto; a versão PI é `${tool}-pi`. Sem `tool` = painel sem controle por ferramenta (sempre liberado) */
  tool?: string
  desabilitado?: boolean
  /** tooltip mostrado (com cursor "proibido") quando `desabilitado` */
  motivo?: string
  run: (modelo: ModeloRel) => void
  /** true = formato sem capa (ex.: interativo): aparece nas duas abas, liberado por tool ou tool-pi */
  semModelo?: boolean
  /** true = só existe na versão Pacto */
  soPacto?: boolean
}
export interface RelDoc {
  id: string; nome: string; area: string; acoes: RelAcao[]
  /** linha cinza sob o nome: o que o relatório mostra */
  descricao?: string
  /** ícone e cor (do tema do relatório) à esquerda do nome */
  icone?: React.ElementType
  cor?: string
  /** etiqueta "Novo" ao lado do nome */
  novo?: boolean
  /** ferramenta (controle de acesso) do relatório inteiro: vale pras ações que não têm `tool` própria. Ver ALL_TOOL_IDS em src/lib/tool-access.ts */
  tool?: string
}

const FMT: Record<FmtRel, { label: string; icon: React.ElementType; cor: string }> = {
  aovivo: { label: 'Interativo', icon: MonitorPlay, cor: '#10956D' },
  pptx: { label: 'Apresentação', icon: Presentation, cor: '#9D4CB3' },
  pdf: { label: 'PDF', icon: FileText, cor: '#1B3A6B' },
  editavel: { label: 'PDF editável', icon: Pencil, cor: '#B45309' },
  revista: { label: 'Revista', icon: BookOpen, cor: '#0E9DB8' },
  zipt: { label: 'Por território (.zip)', icon: Archive, cor: '#0F766E' },
  zipc: { label: 'Por cidade (.zip)', icon: Archive, cor: '#0F766E' },
  zip: { label: 'Todas as cidades (.zip)', icon: Archive, cor: '#0F766E' },
}
const MODELOS: { id: ModeloRel; label: string; btn: typeof CAPA_PACTOS_BTN | typeof CAPA_PI_BTN }[] = [
  { id: 'pactos', label: 'Pacto pelas Crianças', btn: CAPA_PACTOS_BTN },
  { id: 'pi', label: 'Primeira Infância', btn: CAPA_PI_BTN },
]

const liberada = (a: RelAcao, m: ModeloRel, tools: string[]) =>
  !a.tool ? m === 'pactos' || !!a.semModelo
  : a.semModelo ? tools.includes(a.tool) || tools.includes(`${a.tool}-pi`)
    : m === 'pactos' ? tools.includes(a.tool) : !a.soPacto && tools.includes(`${a.tool}-pi`)

export default function RelatoriosMenu({ docs, tools, atual, ocupado = false }: { docs: RelDoc[]; tools: string[]; /** documento(s) da página aberta; vários quando o geral também vale (ex.: aba de mortalidade materna → 'materna' e 'geral') */ atual?: string | string[]; ocupado?: boolean }) {
  const ehAtual = (id: string) => (Array.isArray(atual) ? atual.includes(id) : atual === id)
  const [aberto, setAberto] = useState(false)
  const isAdmin = useCardActionsOpcional()?.isAdmin ?? false // seletor Pacto | Primeira Infância e "quem pode ver" de cada relatório: só o admin vê
  const [acessoDoc, setAcessoDoc] = useState<RelDoc | null>(null)
  const [modelo, setModelo] = useState<ModeloRel>('pactos')
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!aberto) return
    const fora = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setAberto(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setAberto(false) }
    document.addEventListener('mousedown', fora)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', fora); document.removeEventListener('keydown', esc) }
  }, [aberto])

  const temModelo = (m: ModeloRel) => docs.some(d => d.acoes.some(a => !a.semModelo && liberada(a, m, tools)))
  const modelosOk = MODELOS.filter(m => temModelo(m.id))
  const m = modelosOk.some(x => x.id === modelo) ? modelo : (modelosOk[0]?.id ?? 'pactos')

  const visiveis = docs.map(d => ({ ...d, acoes: d.acoes.map(a => ({ ...a, tool: a.tool ?? d.tool })).filter(a => liberada(a, m, tools)) })).filter(d => d.acoes.length)
  if (!docs.some(d => d.acoes.some(a => liberada({ ...a, tool: a.tool ?? d.tool }, 'pactos', tools) || liberada({ ...a, tool: a.tool ?? d.tool }, 'pi', tools)))) return null
  const areas = [...new Set(visiveis.map(d => d.area))]

  return (
    <div ref={ref} className="relative self-end shrink-0">
      <button
        onClick={() => setAberto(a => !a)}
        disabled={ocupado}
        className="flex items-center gap-1.5 rounded-lg px-3 text-white text-xs font-bold disabled:opacity-60"
        style={{ background: '#1B3A6B', height: 30 }}
        title={ocupado ? 'Gerando…' : 'Relatórios, apresentações e modo interativo'}
      >
        <FileText className={`w-3.5 h-3.5 ${ocupado ? 'animate-pulse' : ''}`} /> Relatórios <ChevronDown className="w-3.5 h-3.5" />
      </button>
      {aberto && (
        // fundo desfocado atrás da janela: destaca o menu do dashboard (clicar nele fecha)
        <div className="fixed inset-0 z-40 backdrop-blur-[3px]" style={{ background: 'rgba(15,23,42,.14)' }} onClick={() => setAberto(false)} aria-hidden />
      )}
      {aberto && (
        <div className="absolute right-0 top-full mt-2 z-50 rounded-xl border border-border bg-white shadow-elev-3 p-3 w-max min-w-[640px] max-w-[94vw] overflow-x-auto">
          {isAdmin && modelosOk.length > 1 && (
            <div className="flex gap-1.5 mb-3">
              {modelosOk.map(x => (
                <button key={x.id} onClick={() => setModelo(x.id)} className="rounded-lg border px-3 py-1.5 text-xs font-bold"
                  style={m === x.id ? { ...x.btn } : { borderColor: 'rgba(27,58,107,.1)', color: '#64748b' }}>
                  {x.label}
                </button>
              ))}
            </div>
          )}
          {/* UMA grade para o menu inteiro: as áreas (Saúde, Educação…) compartilham as colunas, então o PDF/Interativo/etc. alinha entre áreas */}
          {(() => {
            // .zip (por território / cidade / todas) entram na coluna do PDF, como segmentos do mesmo grupo (PDF | Por território | Por cidade)
            const slot = (f: FmtRel): FmtRel => (f.startsWith('zip') ? 'pdf' : f)
            const colunas = (Object.keys(FMT) as FmtRel[]).filter(f => slot(f) === f && visiveis.some(d => d.acoes.some(x => slot(x.fmt) === f)))
            return (
              <div className="grid" style={{ gridTemplateColumns: `minmax(260px, 1fr) repeat(${colunas.length}, max-content)${isAdmin ? ' max-content' : ''}` }}>
                {areas.map((area, ai) => (
                  <Fragment key={area}>
                    <div className={`flex items-center gap-2 uppercase font-extrabold mb-1 pl-2 pb-1.5 ${ai === 0 ? 'pr-0' : 'pr-2'}`} style={{ gridColumn: '1 / -1', marginTop: ai > 0 ? 12 : 0, fontSize: 12, letterSpacing: '0.08em', color: '#1B3A6B', borderBottom: '1px solid #CBD5E1' }}>
                      <span className="rounded-sm" style={{ width: 3, height: 14, background: '#1B3A6B' }} />{area}
                      {ai === 0 && (
                        <button onClick={() => setAberto(false)} aria-label="Fechar" title="Fechar (Esc)"
                          className="ml-auto flex items-center justify-center rounded-md border border-slate-300 bg-white text-slate-600 shadow-sm transition-colors hover:bg-slate-100 hover:text-slate-900 hover:border-slate-400" style={{ width: 28, height: 28 }}>
                          <X className="w-4 h-4" strokeWidth={2.5} />
                        </button>
                      )}
                    </div>
                    {visiveis.filter(d => d.area === area).map((d, i) => {
                      const Ic = d.icone ?? FileText, corDoc = d.cor ?? '#1B3A6B'
                      return (
                        // cada linha é um subgrid das colunas da seção: borda de cima e fundo contínuos, botões alinhados entre as linhas
                        <div key={d.id} className="rounded-lg hover:bg-[rgba(27,58,107,0.04)] transition-colors"
                          style={{ gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: 'subgrid', alignItems: 'center', columnGap: 0,
                            background: ehAtual(d.id) ? 'rgba(27,58,107,.06)' : undefined,
                            borderTop: i > 0 ? '1px dashed #CBD5E1' : undefined, borderTopLeftRadius: i > 0 ? 0 : undefined, borderTopRightRadius: i > 0 ? 0 : undefined, padding: '7px 8px' }}>
                          <div className="flex items-center gap-3 min-w-0 pr-4">
                            <span className="shrink-0 flex items-center justify-center rounded-md" style={{ width: 32, height: 32, background: corDoc, color: '#fff' }}><Ic className="w-4 h-4" /></span>
                            <span className="min-w-0">
                              <span className="flex items-center gap-2 text-slate-800 font-bold uppercase leading-tight" style={{ fontSize: 12, letterSpacing: '0.02em' }}>
                                <span className="truncate">{d.nome}</span>
                                {d.novo && <span className="shrink-0 rounded-sm px-1.5 py-px text-[9px] font-extrabold uppercase tracking-wide" style={{ background: '#D1FAE5', color: '#047857' }}>Novo</span>}
                                {ehAtual(d.id) && <span className="shrink-0 text-[10px] font-bold text-emerald-700">aberto agora</span>}
                              </span>
                              {d.descricao && <span className="block text-slate-400 leading-snug mt-0.5" style={{ fontSize: 12, maxWidth: 560 }}>{d.descricao}</span>}
                            </span>
                          </div>
                          {colunas.map(f => {
                            const grupo = d.acoes.filter(x => slot(x.fmt) === f)
                            const corG = FMT[grupo[0]?.fmt ?? f].cor
                            return (
                              <div key={f} className="flex items-center px-1">
                                {grupo.length > 0 && (
                                  <span className="inline-flex rounded-lg border overflow-hidden" style={grupo[0].desabilitado ? { borderColor: '#CBD5E1', background: '#F1F5F9' } : { borderColor: `${corG}66`, background: `${corG}14` }}>
                                    {grupo.map((x, gi) => {
                                      const { label: labelFmt, icon: Icon, cor } = FMT[x.fmt]
                                      const label = x.rotulo ?? labelFmt
                                      return (
                                        <span key={x.rotulo ?? x.fmt} title={x.desabilitado ? x.motivo : undefined} style={{ ...(x.desabilitado ? { cursor: 'not-allowed' } : null), ...(gi > 0 ? { borderLeft: `1px solid ${corG}44` } : null) }}>
                                          <button onClick={() => { setAberto(false); x.run(m) }} disabled={x.desabilitado}
                                            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold whitespace-nowrap transition-colors disabled:cursor-not-allowed"
                                            onMouseEnter={e => { if (!x.desabilitado) e.currentTarget.style.background = `${cor}26` }}
                                            onMouseLeave={e => { e.currentTarget.style.background = '' }}
                                            style={x.desabilitado ? { background: '#F1F5F9', color: '#94A3B8' } : { color: cor }}>
                                            {gi === 0 && <Icon className="w-3.5 h-3.5" />}{label}
                                          </button>
                                        </span>
                                      )
                                    })}
                                  </span>
                                )}
                              </div>
                            )
                          })}
                          {isAdmin && (
                            <div className="flex items-center pl-2">
                              <button type="button" onClick={() => setAcessoDoc(d)} aria-label={`Quem pode ver: ${d.nome}`} title="Quem pode ver este relatório (só admin)"
                                className="flex items-center justify-center rounded-md border border-slate-200 bg-white text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors" style={{ width: 28, height: 28 }}>
                                <UsersRound className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </Fragment>
                ))}
              </div>
            )
          })()}
        </div>
      )}
      {acessoDoc && <AcessoRelatorioModal doc={acessoDoc} onClose={() => setAcessoDoc(null)} />}
    </div>
  )
}
