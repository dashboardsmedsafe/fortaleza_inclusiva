'use client'

import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { clearAuthFetchCache } from '@/lib/authFetch'

/**
 * Avisos de "dados atualizados" (cache) e "sistema atualizado" (novo deploy) —
 * extraído de app-client.tsx pra reaproveitar também nos painéis públicos
 * (Painel Aberto - PPAIC, Painel Cidades - Educação), que não passam pelo
 * wrapper do app autenticado. Sem gate de usuário aqui: as rotas que ele
 * chama (/api/cache-status, /api/build-info) já são públicas.
 */
export default function UpdateBanners({ escopo }: { escopo?: 'ppaic' } = {}) {
  const [cacheUpdated, setCacheUpdated] = useState(false)
  const [novaVersao, setNovaVersao] = useState(false)

  // Ideia #13 — banner de "dados atualizados" comparando generatedAt com última visita
  useEffect(() => {
    fetch(`/api/cache-status${escopo ? `?escopo=${escopo}` : ''}`).then(r => r.json()).then(({ generatedAt }: { generatedAt: string | null }) => {
      if (!generatedAt) return
      const chave = escopo ? `lastCacheAt:${escopo}` : 'lastCacheAt'
      const last = localStorage.getItem(chave)
      if (last && last !== generatedAt) setCacheUpdated(true)
      localStorage.setItem(chave, generatedAt)
    }).catch(() => {})
  }, [escopo])

  // Banner "nova versão disponível" — compara o buildId que a página carregou
  // com o buildId atual do servidor (/api/build-info, muda sozinho a cada
  // deploy na Vercel). Só a comparação no mount não bastava: quem já está com
  // a aba aberta há horas nunca ia ver o aviso — por isso o poll (10min) +
  // recheck ao voltar o foco na aba, sem precisar de reload nenhum pra
  // detectar. 10min (era 60min até 2026-11-18): esta checagem também esvazia o
  // cache do authFetch (que agora dura até 6h), então ela define quanto tempo
  // um número velho pode ficar na tela depois de um deploy. Custo ~zero:
  // /api/build-info vai sem Authorization e tem CDN-Cache-Control de 5min — a
  // CDN responde, a função roda no máx. 1x a cada 5min por região, não 1x por aba.
  useEffect(() => {
    let buildIdAtual: string | null = null
    let cancelado = false
    const checar = () => {
      fetch('/api/build-info').then(r => r.json()).then(({ buildId }: { buildId: string }) => {
        if (cancelado) return
        if (buildIdAtual === null) { buildIdAtual = buildId; return }
        // Deploy novo = caches em data/ novos: esvazia o cache do authFetch (dura até 6 h) pra próxima aba já buscar o dado novo, sem misturar com o velho.
        if (buildId !== buildIdAtual) { setNovaVersao(true); clearAuthFetchCache(); buildIdAtual = buildId }
      }).catch(() => {})
    }
    checar()
    const intervalo = setInterval(checar, 10 * 60 * 1000)
    const aoFocar = () => checar()
    document.addEventListener('visibilitychange', aoFocar)
    return () => {
      cancelado = true
      clearInterval(intervalo)
      document.removeEventListener('visibilitychange', aoFocar)
    }
  }, [])

  if (!cacheUpdated && !novaVersao) return null

  return (
    <>
      {cacheUpdated && (
        <div className="shrink-0 flex items-center justify-between px-4 py-1.5 text-xs font-medium" style={{ background: 'rgba(27,58,107,.07)', color: '#1B3A6B' }}>
          <span className="flex items-center gap-1.5"><RefreshCw className="w-3 h-3" /> Dados atualizados desde sua última visita.</span>
          <div className="flex items-center gap-1.5">
            <button onClick={() => window.location.reload()} className="rounded px-2 py-0.5 font-semibold bg-white/60 hover:bg-white transition-colors">Atualizar agora</button>
            <button onClick={() => setCacheUpdated(false)} className="rounded px-2 py-0.5 hover:bg-white/60 transition-colors">Dispensar</button>
          </div>
        </div>
      )}

      {novaVersao && (
        <div className="shrink-0 flex items-center justify-between px-4 py-1.5 text-xs font-medium" style={{ background: 'rgba(232,101,10,.10)', color: '#e8650a' }}>
          <span className="flex items-center gap-1.5"><RefreshCw className="w-3 h-3" /> O sistema foi atualizado. Os números também podem ter mudado.</span>
          <div className="flex items-center gap-1.5">
            <button onClick={() => window.location.reload()} className="rounded px-2 py-0.5 font-semibold bg-white/70 hover:bg-white transition-colors">Atualizar agora</button>
            <button onClick={() => setNovaVersao(false)} className="rounded px-2 py-0.5 hover:bg-white/60 transition-colors">Dispensar</button>
          </div>
        </div>
      )}
    </>
  )
}
