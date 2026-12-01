'use client'


import { authFetch } from '@/lib/authFetch'
import { useRefreshCooldown } from '@/lib/useRefreshCooldown'
import { Fragment, useEffect, useState } from 'react'
import { MapPin, Maximize2, Minimize2, RefreshCw, MapPinned } from 'lucide-react'
import PainelSelo from './PainelSelo'
import CardToolButtons from './CardToolButtons'
import { corNav } from '@/lib/nav-items'
import { useCorTitulos } from '@/lib/useCorTitulos'
import CoberturaVacinalCEView from './CoberturaVacinalCEView'
import IndicadoresCEView from './IndicadoresCEView'
import RelatorioIAModal from './RelatorioIAModal'
import RelatoriosMenu, { type RelDoc } from './RelatoriosMenu'
import ApresentacaoCEModal from './ApresentacaoCEModal'
import CarregandoFI from './CarregandoFI'

const TABS = [
  { id: 'indicadores',          label: 'Nascidos Vivos e Mortalidade', bg: '#1B3A6B' },
  { id: 'cobertura-vacinal',    label: 'Cobertura Vacinal',     bg: '#7C3AED' },
]

export default function ApresentacaoDashboard({ onTogglePresentation, isPresenting }: { onTogglePresentation?: () => void; isPresenting?: boolean }) {
  const [activeTab, setActiveTab] = useState('indicadores')
  useCorTitulos(TABS.find(t => t.id === activeTab)?.bg)
  const [atualizadoEm, setAtualizadoEm] = useState<string | null>(null)
  const cidade = '' // painel só de Fortaleza: sem filtro de cidade
  const [reloadKey, setReloadKey] = useState(0)
  const { onCooldown, trigger } = useRefreshCooldown()
  // eslint-disable-next-line react-hooks/set-state-in-effect -- carimbo "atualizado em" — depende do relógio quando o recorte muda, não é derivável do render
  useEffect(() => { setAtualizadoEm(new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })) }, [cidade, reloadKey])

  /* ── Relatório IA ──────────────────────────────────────────────────────── */
  const [relOpen, setRelOpen] = useState(false)
  const [relLoading, setRelLoading] = useState(false)
  const [relHtml, setRelHtml] = useState<string | null>(null)
  const [relMun, setRelMun] = useState<string | null>(null)
  const [relError, setRelError] = useState<string | null>(null)

  async function gerarRelatorio() {
    setRelOpen(true); setRelLoading(true); setRelHtml(null); setRelError(null); setRelMun(null)
    try {
      const qs = cidade ? `?cidade=${encodeURIComponent(cidade)}` : ''
      const res = await authFetch(`/api/ce-gerar-relatorio${qs}`)
      const d = await res.json()
      if (res.ok && d.html) { setRelHtml(d.html); setRelMun(d.municipio ?? null) }
      else setRelError(d.error ?? 'Erro ao gerar relatório')
    } catch (e) {
      setRelError(e instanceof Error ? e.message : 'Erro de rede')
    } finally {
      setRelLoading(false)
    }
  }

  /* Apresentação: preview em HTML (mesmo padrão do PPI Geral); o .pptx e o PDF saem de dentro do preview */
  const [apresOpen, setApresOpen] = useState(false)
  const [apresLoading, setApresLoading] = useState(false)
  const [apresHtml, setApresHtml] = useState<string | null>(null)
  const [apresError, setApresError] = useState<string | null>(null)
  const apresQuery = cidade ? `?cidade=${encodeURIComponent(cidade)}` : ''

  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- botão "Apresentação" está fora da UI por enquanto; função mantida para reativar depois
  async function abrirApresentacao() {
    setApresOpen(true); setApresLoading(true); setApresHtml(null); setApresError(null)
    try {
      const res = await authFetch(`/api/ce-gerar-relatorio${apresQuery}${apresQuery ? '&' : '?'}formato=slides`)
      const d = await res.json()
      if (res.ok && d.html) setApresHtml(d.html)
      else setApresError(d.error ?? 'Erro ao gerar apresentação')
    } catch (e) {
      setApresError(e instanceof Error ? e.message : 'Erro de rede')
    } finally {
      setApresLoading(false)
    }
  }

  const relDocs: RelDoc[] = [{
    id: 'ceara', nome: 'Fortaleza Inclusiva Primeira Infância', area: 'Primeira Infância', icone: MapPinned, cor: '#1B3A6B',
    descricao: 'Nascidos vivos, mortalidade materna e infantil e cobertura vacinal, com análise por IA',
    acoes: [
      /* por enquanto só o PDF: o botão "Apresentação" (abrirApresentacao + ApresentacaoCEModal) fica fora da UI */
      { fmt: 'pdf', semModelo: true, run: gerarRelatorio },
    ],
  }]

  const cidadeAtual = cidade || null

  const botao = 'self-end flex items-center justify-center gap-1.5 rounded-lg border transition-all shrink-0'
  return (
    <div className="flex-1 flex flex-col overflow-hidden" style={{ background: '#F1F5FA' }}>
      <header className="shrink-0 h-[73px] px-6 flex items-center gap-4 border-b border-border" style={{ background: '#FFFFFF' }}>
        <div className="flex items-center gap-3.5 min-w-0">
          <PainelSelo icon={MapPinned} cor={corNav('dashboard-apresentacao')} />
          <div className="flex flex-col leading-none min-w-0 pt-[3px]">
            <span className="uppercase truncate" style={{ fontSize: 10, lineHeight: '14px', letterSpacing: '0.14em', fontWeight: 700, color: '#8896AD' }}>
              Governo do Ceará · Primeira Infância
            </span>
            <h1 className="uppercase truncate" style={{ fontSize: 24, fontWeight: 800, letterSpacing: '0.1em', color: '#1B3A6B', marginTop: 2 }}>
              Fortaleza Inclusiva
            </h1>
          </div>

          <div className="hidden xl:flex items-center gap-2 rounded-full shrink-0" style={{ background: '#F4F7FC', border: '1px solid #E7EDF6', padding: '5px 12px' }}>
            <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: '#94A3B8' }} />
            <span className="truncate max-w-[190px]" style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>Fortaleza</span>
            {atualizadoEm && (
              <>
                <span style={{ width: 1, height: 14, background: '#DEE5EF' }} />
                <span style={{ fontSize: 12, fontWeight: 600, color: '#94A3B8' }}>{atualizadoEm}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex-1" />

        <div className="flex items-center gap-3 shrink-0">
          <RelatoriosMenu docs={relDocs} tools={[]} atual="ceara" ocupado={relLoading || apresLoading} />
          <CardToolButtons />
          <button
            onClick={() => trigger(() => setReloadKey((k) => k + 1))}
            disabled={onCooldown}
            title={atualizadoEm ? `Atualizado às ${atualizadoEm} — atualizar` : 'Atualizar'}
            className={`${botao} disabled:opacity-60`}
            style={{ width: 30, height: 30, border: '1px solid #A9B8D3', background: '#fff', color: '#64748B' }}
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          {onTogglePresentation && (
            <button
              onClick={onTogglePresentation}
              title={isPresenting ? 'Sair da apresentação (Esc)' : 'Modo apresentação'}
              className={botao}
              style={{ background: 'rgba(27,58,107,.08)', borderColor: 'rgba(27,58,107,.25)', color: '#1B3A6B', width: 30, height: 30 }}
            >
              {isPresenting ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>
      </header>

      <nav className="shrink-0 bg-[#F8FAFD] border-b border-border px-2.5 pt-1 pb-0 flex items-center gap-[3.6px] overflow-x-auto no-scrollbar">
        {TABS.map((tab, i) => {
          const active = activeTab === tab.id
          return (
            <Fragment key={tab.id}>
              {i > 0 && <span className="w-px h-4 bg-border shrink-0" />}
              <button
                onClick={() => setActiveTab(tab.id)}
                style={{ background: 'transparent', borderColor: active ? tab.bg : 'transparent', color: tab.bg, fontSize: 12, fontWeight: 700, letterSpacing: '0.02em', whiteSpace: 'nowrap' }}
                className={`px-[5px] pt-1.5 pb-1 border-b-4 uppercase flex items-center gap-2 transition-all ${active ? '' : 'hover:bg-surface'}`}
              >
                {tab.label}
              </button>
            </Fragment>
          )
        })}
      </nav>

      {/* ── TAB VIEWS (montadas sob demanda; key força remount no refresh — mas o
           remount sozinho não ignora o cache de 60s do authFetch, por isso o
           forceOnMount abaixo: reloadKey só é > 0 depois de um clique em "Atualizar") ── */}
      <div className="flex-1 flex flex-col min-h-0" style={{ display: activeTab === 'indicadores' ? 'flex' : 'none' }}>
        <IndicadoresCEView key={`ind-${cidade}-${reloadKey}`} cidade={cidadeAtual} active={activeTab === 'indicadores'} forceOnMount={reloadKey > 0} />
      </div>
      <div className="flex-1 flex flex-col min-h-0" style={{ display: activeTab === 'cobertura-vacinal' ? 'flex' : 'none' }}>
        <CoberturaVacinalCEView key={`cv-${cidade}-${reloadKey}`} cidade={cidadeAtual} active={activeTab === 'cobertura-vacinal'} forceOnMount={reloadKey > 0} />
      </div>

      <ApresentacaoCEModal open={apresOpen} loading={apresLoading} html={apresHtml} error={apresError} query={apresQuery} onClose={() => setApresOpen(false)} />
      <RelatorioIAModal
        open={relOpen}
        loading={relLoading}
        html={relHtml}
        municipio={relMun}
        error={relError}
        carregando={<CarregandoFI titulo="Gerando relatório" />}
        onClose={() => setRelOpen(false)}
      />
    </div>
  )
}
