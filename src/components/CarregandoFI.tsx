'use client'

import { useEffect, useState } from 'react'

/* Tela de carregamento do relatório/apresentação do Fortaleza Inclusiva — tela própria (não imita o fundo do relatório):
   fundo cheio em degradê da marca com confetes flutuando, logo branca, anel com a marca girando e a lista de etapas
   que vão sendo concluídas uma a uma (feito / em andamento / aguardando). */
const ORANGE = '#EA5F28', TEAL = '#1EACB3', YELLOW = '#F3AC22', CORAL = '#DC4850'
const ETAPAS = [
  { label: 'Reunindo os nascidos vivos de Fortaleza', color: TEAL },
  { label: 'Analisando a mortalidade materna', color: CORAL },
  { label: 'Analisando a mortalidade infantil', color: ORANGE },
  { label: 'Conferindo a cobertura vacinal', color: YELLOW },
  { label: 'Sintetizando com inteligência artificial', color: '#FFFFFF' },
]
/* confetes decorativos: posição (%), tamanho (px), rotação, atraso (s) */
const CONFETES = [
  { x: 8, y: 14, w: 22, h: 54, r: 18, c: ORANGE, d: 0 }, { x: 88, y: 12, w: 18, h: 46, r: -24, c: YELLOW, d: 0.8 },
  { x: 15, y: 72, w: 26, h: 60, r: -32, c: CORAL, d: 1.4 }, { x: 82, y: 70, w: 20, h: 52, r: 28, c: TEAL, d: 0.4 },
  { x: 48, y: 6, w: 14, h: 36, r: 40, c: YELLOW, d: 1.9 }, { x: 60, y: 88, w: 18, h: 44, r: -14, c: ORANGE, d: 1.1 },
  { x: 30, y: 40, w: 12, h: 30, r: 62, c: TEAL, d: 2.3 }, { x: 72, y: 38, w: 12, h: 30, r: -58, c: CORAL, d: 0.6 },
]

export default function CarregandoFI({ titulo = 'Gerando relatório', eyebrow = 'Fortaleza Inclusiva' }: { titulo?: string; eyebrow?: string }) {
  const [etapa, setEtapa] = useState(0)
  useEffect(() => {
    const iv = setInterval(() => setEtapa((e) => Math.min(e + 1, ETAPAS.length - 1)), 2600)
    return () => clearInterval(iv)
  }, [])

  return (
    <div className="h-full w-full flex flex-col items-center relative overflow-y-auto overflow-x-hidden select-none"
      style={{ justifyContent: 'safe center', padding: '16px 0', background: 'linear-gradient(135deg,#0B4D6E 0%,#1887B6 55%,#1EACB3 100%)' }} role="status" aria-live="polite" aria-label={titulo}>
      {CONFETES.map((c, i) => (
        <i key={i} style={{ position: 'absolute', left: `${c.x}%`, top: `${c.y}%`, width: c.w, height: c.h, borderRadius: 5, background: c.c, opacity: 0.85, transform: `rotate(${c.r}deg)`, animation: `fiConf 5s ease-in-out ${c.d}s infinite` }} />
      ))}
      <div style={{ position: 'absolute', right: '-12%', top: '-30%', width: 620, height: 620, borderRadius: '50%', background: 'rgba(255,255,255,.07)' }} />
      <div style={{ position: 'absolute', left: '-10%', bottom: '-35%', width: 560, height: 560, borderRadius: '50%', background: 'rgba(0,0,0,.10)' }} />

      <div className="relative flex flex-col items-center" style={{ zIndex: 2, width: 440, maxWidth: '90vw', color: '#fff' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="fi-logo" src="/fi/fi-logo-branca.png" alt="Fortaleza Inclusiva" style={{ height: 44, marginBottom: 30 }} />

        <div className="fi-ring" style={{ position: 'relative', width: 124, height: 124, display: 'grid', placeItems: 'center' }}>
          <svg width={124} height={124} viewBox="0 0 124 124" style={{ position: 'absolute', inset: 0 }}>
            <circle cx="62" cy="62" r="58" fill="none" stroke="rgba(255,255,255,.22)" strokeWidth="4" />
            <circle cx="62" cy="62" r="58" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeDasharray="84 281"
              style={{ transformOrigin: '62px 62px', animation: 'fiSpin 2s linear infinite' }} />
          </svg>
          <div style={{ position: 'absolute', width: 92, height: 92, borderRadius: '50%', background: '#fff', boxShadow: '0 10px 30px rgba(0,0,0,.25)' }} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/fi/fi-marca.png" alt="" width={62} style={{ position: 'relative', zIndex: 2, height: 'auto', animation: 'fiFloat 4s ease-in-out infinite' }} />
        </div>

        <span style={{ marginTop: 26, fontSize: 12, fontWeight: 800, letterSpacing: '0.22em', textTransform: 'uppercase', color: YELLOW }}>{eyebrow}</span>
        <h2 style={{ marginTop: 6, fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.02em', fontFamily: "'Baloo 2','Bricolage Grotesque','Plus Jakarta Sans',sans-serif", lineHeight: 1.1, textAlign: 'center' }}>{titulo}</h2>
        <div style={{ width: 70, height: 5, borderRadius: 3, background: 'linear-gradient(90deg,#F3AC22,#EA5F28)', marginTop: 12 }} />

        <ul className="fi-steps" style={{ listStyle: 'none', margin: '28px 0 0', padding: 0, width: '100%', display: 'flex', flexDirection: 'column', gap: 11 }}>
          {ETAPAS.map((e, i) => {
            const feito = i < etapa, atual = i === etapa
            return (
              <li key={i} className={atual ? 'fi-atual' : ''} style={{ display: 'flex', alignItems: 'center', gap: 12, opacity: feito || atual ? 1 : 0.45, transition: 'opacity .5s ease' }}>
                <span style={{ width: 22, height: 22, borderRadius: '50%', flexShrink: 0, display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 800,
                  background: feito ? '#fff' : 'transparent', color: '#0B4D6E', border: feito ? '2px solid #fff' : '2px solid rgba(255,255,255,.55)', transition: 'all .4s ease' }}>
                  {feito ? '✓' : atual ? <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#fff', animation: 'fiBlink 1.2s ease-in-out infinite' }} /> : null}
                </span>
                <span style={{ fontSize: 15, fontWeight: atual ? 800 : 600 }}>{e.label}</span>
              </li>
            )
          })}
        </ul>

        <div style={{ marginTop: 26, width: '100%', height: 5, background: 'rgba(255,255,255,.22)', borderRadius: 3, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${((etapa + 1) / ETAPAS.length) * 100}%`, background: '#fff', borderRadius: 3, transition: 'width 1.2s ease' }} />
        </div>
      </div>

      <style>{`
        /* telas baixas: o conteúdo encolhe em vez de ser cortado em cima e embaixo */
        @media (max-height: 820px) { .fi-logo { display: none } .fi-ring { transform: scale(.78); margin: -14px 0 } .fi-steps { margin-top: 16px !important; gap: 7px !important } }
        @media (max-height: 640px) { .fi-ring { display: none } .fi-steps li:not(.fi-atual) { display: none } }
        @keyframes fiSpin { to { transform: rotate(360deg) } }
        @keyframes fiFloat { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-5px) } }
        @keyframes fiBlink { 0%,100% { opacity:1 } 50% { opacity:.3 } }
        @keyframes fiConf { 0%,100% { translate: 0 0 } 50% { translate: 0 -16px } }
      `}</style>
    </div>
  )
}
