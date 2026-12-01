'use client'

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps } from 'react'
import { isAnonimo } from '@/lib/anonimo'
import { useCidadeHover, type CidadeHoverStore } from '@/lib/cidadeHover'
import { normNome } from '@/lib/normNome'

/* Normaliza nome p/ casar mapa (NM_MUN) × banco (end_cidade.nome) */
export const norm = normNome

interface Feature {
  properties: { NM_MUN: string; CD_MUN: string }
  geometry: { type: 'Polygon' | 'MultiPolygon'; coordinates: number[][][] | number[][][][] }
}
interface GeoJSON { type: string; features: Feature[] }

/* Compartilhado entre todas as instâncias de PiauiMap montadas ao mesmo tempo
   (várias abas do dashboard renderizam o mapa em paralelo) — sem isso, cada
   instância baixava os mesmos ~650KB de novo. */
let geoPromise: Promise<GeoJSON | null> | null = null
function loadGeo(): Promise<GeoJSON | null> {
  if (!geoPromise) {
    geoPromise = fetch('/pi-municipios.geojson')
      .then(r => (r.ok ? r.json() : null))
      .catch(() => null)
  }
  return geoPromise
}

const W = 700
const H = 1000

/* projeção linear lon/lat → viewBox (escala uniforme, eixo Y invertido) */
function makeProjection(features: Feature[]) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  const visit = (c: unknown) => {
    if (typeof (c as number[])[0] === 'number') {
      const [lon, lat] = c as number[]
      if (lon < minX) minX = lon; if (lon > maxX) maxX = lon
      if (lat < minY) minY = lat; if (lat > maxY) maxY = lat
    } else (c as unknown[]).forEach(visit)
  }
  features.forEach(f => visit(f.geometry.coordinates))
  const spanX = maxX - minX, spanY = maxY - minY
  const s = Math.min(W / spanX, H / spanY)
  const ox = (W - spanX * s) / 2
  const oy = (H - spanY * s) / 2
  const project = (lon: number, lat: number): [number, number] => [
    ox + (lon - minX) * s,
    oy + (maxY - lat) * s,
  ]
  return { project }
}

type Projected = { name: string; key: string; d: string; cx: number; cy: number; bbox: [number, number, number, number] }

function buildPaths(features: Feature[], project: (lon: number, lat: number) => [number, number]): Projected[] {
  return features.map(f => {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
    const polys = f.geometry.type === 'Polygon'
      ? [f.geometry.coordinates as number[][][]]
      : (f.geometry.coordinates as number[][][][])
    let d = ''
    for (const poly of polys) {
      for (const ring of poly) {
        ring.forEach(([lon, lat], i) => {
          const [x, y] = project(lon, lat)
          if (x < minX) minX = x; if (x > maxX) maxX = x
          if (y < minY) minY = y; if (y > maxY) maxY = y
          d += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1)
        })
        d += 'Z'
      }
    }
    return {
      name: f.properties.NM_MUN,
      key: norm(f.properties.NM_MUN),
      d,
      cx: (minX + maxX) / 2,
      cy: (minY + maxY) / 2,
      bbox: [minX, minY, maxX - minX, maxY - minY],
    }
  })
}

const NAVY2 = '#1B3A6B'
const GREEN = '#10B981'

type VB = [number, number, number, number]
const FULL_VB: VB = [0, 0, W, H]

/* ajusta o bbox do município ao aspecto do viewBox, com padding */
function fitVB([bx, by, bw, bh]: [number, number, number, number], pad = 1.7, aspect = W / H): VB {
  let w = bw, h = bh
  if (w / h > aspect) h = w / aspect
  else w = h * aspect
  w *= pad; h *= pad
  // não deixar zoom exagerado em municípios minúsculos
  const minW = W * 0.14, minH = H * 0.14
  if (w < minW) { w = minW; h = w / aspect }
  if (h < minH) { h = minH; w = h * aspect }
  const cx = bx + bw / 2, cy = by + bh / 2
  return [cx - w / 2, cy - h / 2, w, h]
}

/* bbox que envolve um grupo de municípios (zoom por território) */
function unionBbox(list: Projected[]): [number, number, number, number] | undefined {
  if (!list.length) return undefined
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const p of list) {
    const [bx, by, bw, bh] = p.bbox
    if (bx < minX) minX = bx
    if (by < minY) minY = by
    if (bx + bw > maxX) maxX = bx + bw
    if (by + bh > maxY) maxY = by + bh
  }
  return [minX, minY, maxX - minX, maxY - minY]
}

/* interpola do cinza-claro até verde escuro conforme intensidade 0..1 */
function heatColor(t: number): string {
  const from = [222, 232, 226]   // #DEE8E2
  const to   = [13, 95, 60]      // #0D5F3C
  const c = from.map((f, i) => Math.round(f + (to[i] - f) * Math.max(0, Math.min(1, t))))
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`
}

/* fundo padrão de todos os mapas (2026-10-30, pedido do usuário): halo claro atrás do estado em vez de cinza-azulado chapado */
const FUNDO_PADRAO = 'radial-gradient(ellipse 80% 65% at 50% 48%, #FFFFFF 0%, #F3F7FC 48%, #E1E9F4 100%)'
const defaultHeatValueFormatter = (v: number) => v.toLocaleString('pt-BR')

/** Realce do município que está sob o mouse na LISTA ao lado (hover cruzado). Componente à parte pra que só ELE renderize quando o hover muda — o mapa inteiro
 *  (~224 paths) não. Mesmo contorno do realce do hover normal; some quando o mouse está no próprio mapa (aí quem desenha é o realce local). */
function RealceExterno({ store, paths, selecionado, localAtivo }: { store: CidadeHoverStore; paths: Projected[]; selecionado?: string; localAtivo: boolean }) {
  const nome = useCidadeHover(store)
  if (!nome || localAtivo) return null
  const k = norm(nome)
  const p = paths.find(x => x.key === k)
  if (!p || k === selecionado) return null
  return <path d={p.d} fill="rgba(255,255,255,.16)" stroke="#0F2347" strokeWidth={1.8} strokeLinejoin="round" vectorEffect="non-scaling-stroke"
    style={{ pointerEvents: 'none', filter: 'drop-shadow(0 2px 4px rgba(15,35,71,.45))' }} />
}

/** Faixa do mapa de calor por classes (tema Pacto): cor própria + teste do valor. A legenda vira botões; clicar numa faixa apaga as outras em cinza. */
export interface FaixaMapa { label: string; cor: string; test: (v: number) => boolean }

function PiauiMapInner({ selectedCity, zoomCities, apagarFora, onSelectCity, heatValues: heatValuesProp, heatColorFn: heatColorFnProp, heatLabel, heatValueFormatter, noDataFill, selectedFill, selectedStroke, faixas, fundo = FUNDO_PADRAO, realce = true, hoverStore }: { /** hover cruzado com a lista de municípios ao lado: o mesmo `criarCidadeHover()` passado ao `BarListChart` (não re-renderiza a tela) */ hoverStore?: CidadeHoverStore; /** fundo do mapa (CSS `background`); padrão: halo claro atrás do estado (degradê radial) */ fundo?: string; /** sombra sob a silhueta do estado + realce do município sob o mouse (contorno escuro, clareia, etiqueta com nome e valor junto ao cursor); ligado por padrão em todos os mapas */ realce?: boolean; selectedCity?: string; zoomCities?: string[]; /** com zoomCities e sem cidade selecionada: apaga (cinza) as cidades de fora do recorte */ apagarFora?: boolean; onSelectCity?: (nome: string) => void; heatValues?: Record<string, number>; heatColorFn?: (v: number) => string; heatLabel?: string; heatValueFormatter?: (v: number) => string; noDataFill?: string; selectedFill?: string; selectedStroke?: string; /** mapa de calor por faixas clicáveis (substitui a escala contínua) */ faixas?: FaixaMapa[] }) {
  /* Com cidade selecionada a tela costuma refazer a consulta só dessa cidade (os outros municípios somem e a escala muda).
     Congela os valores/cores do mapa do momento SEM seleção, pra cor da cidade no zoom ser a de antes do clique em qualquer mapa.
     Chave: rótulo + recorte, então trocar métrica/ano/território invalida o congelado. */
  const frozenHeat = useRef<{ k: string; v: typeof heatValuesProp; fn: typeof heatColorFnProp } | null>(null)
  const heatKey = `${heatLabel ?? ''}|${(zoomCities ?? []).join(',')}`
  // eslint-disable-next-line react-hooks/refs -- congela valores/cores do mapa no momento anterior ao clique na cidade (cache de render intencional)
  if (!selectedCity || frozenHeat.current?.k !== heatKey) frozenHeat.current = { k: heatKey, v: heatValuesProp, fn: heatColorFnProp }
  const heatValues = frozenHeat.current.v
  const [faixaAtiva, setFaixaAtiva] = useState<number | null>(null)
  const heatColorFn = frozenHeat.current.fn
  const [geo, setGeo] = useState<GeoJSON | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const [mouse, setMouse] = useState<{ x: number; y: number } | null>(null) // posição do cursor na caixa do mapa (só com `realce`)
  // Tamanho REAL do tooltip, medido antes de pintar, pra mantê-lo dentro do cartão (a regra antiga — virar à esquerda só depois de 60% da largura — cortava
  // tooltips compridos em mapas estreitos: "ANÍSIO DE ABREU 8,7 por mil…", achado 2026-10-30). O tamanho só muda com o município/valor ou quando o tooltip aparece.
  const tipRef = useRef<HTMLDivElement>(null)
  const [tip, setTip] = useState({ w: 0, h: 0 })
  const tipVisivel = !!(hovered && mouse)
  useLayoutEffect(() => {
    const el = tipRef.current
    if (el) setTip(t => (t.w === el.offsetWidth && t.h === el.offsetHeight ? t : { w: el.offsetWidth, h: el.offsetHeight }))
  // eslint-disable-next-line react-hooks/refs -- deps do efeito de medida do tooltip usam o valor congelado acima
  }, [hovered, heatValues, tipVisivel])
  const [vb, setVb] = useState<VB>(FULL_VB)
  const vbRef = useRef<VB>(FULL_VB)
  const rafRef = useRef<number | undefined>(undefined)
  /* proporção real da caixa: o enquadramento do zoom usa ela (não a do estado inteiro), senão sobra faixa vazia nas laterais */
  const boxRef = useRef<HTMLDivElement>(null)
  const [asp, setAsp] = useState(W / H)
  useEffect(() => {
    const el = boxRef.current
    if (!el) return
    const ro = new ResizeObserver(() => { if (el.clientHeight > 0) setAsp(Math.round((el.clientWidth / el.clientHeight) * 20) / 20) })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    let cancelled = false
    loadGeo().then(d => { if (d && !cancelled) setGeo(d) })
    return () => { cancelled = true }
  }, [])

  const paths = useMemo(() => {
    if (!geo) return []
    const { project } = makeProjection(geo.features)
    return buildPaths(geo.features, project)
  }, [geo])

  const selKey = selectedCity ? norm(selectedCity) : ''
  const selected = selKey ? paths.find(p => p.key === selKey) : undefined
  const hoveredPath = hovered ? paths.find(p => p.key === hovered) : undefined
  const fmtHeatValue = heatValueFormatter ?? defaultHeatValueFormatter

  /* zoom por grupo de municípios (ex.: território inteiro) — só quando não há
     1 cidade específica selecionada, senão o zoom de cidade tem prioridade */
  const zoomKeys = useMemo(() => new Set((zoomCities ?? []).map(norm)), [zoomCities])
  const zoomBbox = useMemo(
    () => selected || !zoomKeys.size ? undefined : unionBbox(paths.filter(p => zoomKeys.has(p.key))),
    [paths, zoomKeys, selected],
  )

  /* escala do mapa de calor (log-suavizada p/ realçar municípios menores) */
  // eslint-disable-next-line react-hooks/preserve-manual-memoization -- heatMax é derivado dos valores congelados (ref): o memo manual é intencional
  const heatMax = useMemo(() => {
    // eslint-disable-next-line react-hooks/refs -- escala de calor lê os valores congelados (ref)
    if (!heatValues) return 0
    // eslint-disable-next-line react-hooks/refs -- escala de calor lê os valores congelados (ref)
    return Object.values(heatValues).reduce((m, v) => (v > m ? v : m), 0)
  // eslint-disable-next-line react-hooks/preserve-manual-memoization -- heatMax é derivado dos valores congelados (ref): o memo manual é intencional
  }, [heatValues])

  /* anima o viewBox (zoom) do estado atual até o alvo */
  useEffect(() => {
    const target: VB = selected ? fitVB(selected.bbox, 1.7, asp) : zoomBbox ? fitVB(zoomBbox, 1.2, asp) : FULL_VB
    const from = vbRef.current
    const dur = 600
    let start: number | null = null
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    const ease = (t: number) => 1 - Math.pow(1 - t, 3)
    const step = (ts: number) => {
      if (start === null) start = ts
      const t = Math.min(1, (ts - start) / dur)
      const e = ease(t)
      const cur: VB = [
        from[0] + (target[0] - from[0]) * e,
        from[1] + (target[1] - from[1]) * e,
        from[2] + (target[2] - from[2]) * e,
        from[3] + (target[3] - from[3]) * e,
      ]
      vbRef.current = cur
      setVb(cur)
      if (t < 1) rafRef.current = requestAnimationFrame(step)
    }
    rafRef.current = requestAnimationFrame(step)
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current) }
  }, [selected, zoomBbox, asp])

  return (
    <div className="ppi-mapa relative w-full h-full overflow-hidden rounded-[6px] flex flex-col min-w-0" style={{ background: fundo }}>
      {/* eco do próprio mapa, ampliado: recorte quadrado 100% dentro do estado (achado por varredura) + slice = cobre o card inteiro, sem vazio */}
      {geo && (
        <svg viewBox="240 500 280 280" className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="xMidYMid slice" style={{ opacity: 0.8 }} aria-hidden>
          {paths.map(p => <path key={p.key + p.cx} d={p.d} fill="#FBFCFE" stroke="#B7C4D6" strokeWidth={0.8} strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />)}
        </svg>
      )}
      {heatLabel && (
        <span
          className="self-start m-2 mb-4 z-10 rounded-md px-2 py-1 bg-white/85 shadow-sm uppercase"
          style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.04em', color: NAVY2 }}
        >
          {heatLabel}
        </span>
      )}
      <div ref={boxRef} className="relative flex-1 min-h-0 min-w-0">
        {!geo ? (
          <div className="absolute inset-0 flex items-center justify-center text-gray-400 text-xs">Carregando mapa…</div>
        ) : (
          <svg viewBox={vb.map(n => n.toFixed(1)).join(' ')} className="w-full h-full" preserveAspectRatio="xMidYMid meet">
            <g style={realce ? { filter: 'drop-shadow(0 5px 8px rgba(15,35,71,.30))' } : undefined}>
              {/* contorno externo do estado: traço escuro por baixo; os municípios (por cima) cobrem a metade de dentro, sobra só a de fora */}
              {paths.map(p => <path key={'o' + p.key + p.cx} d={p.d} fill="none" stroke="#9AAABF" strokeWidth={2} strokeLinejoin="round" vectorEffect="non-scaling-stroke" style={{ pointerEvents: 'none' }} />)}
              {/* eslint-disable-next-line react-hooks/refs -- cor de cada município vem dos valores congelados (ref) */}
              {paths.map(p => {
                const isSel = selected && p.key === selected.key
                const isHover = hovered === p.key && !isSel
                const heatV = heatValues?.[p.key]
                const fxIdx = faixas && heatV !== undefined ? faixas.findIndex(f => f.test(heatV)) : -1
                const dim = (selected && !isSel) || (!selected && apagarFora && zoomKeys.size > 0 && !zoomKeys.has(p.key)) || (faixaAtiva != null && !isSel && fxIdx !== faixaAtiva)
                // Cidade sem dado nenhum (ex.: Teresina/Parnaíba, fora do programa de
                // Assistência) fica em branco — não entra na escala como se fosse 0.
                const semDado = !!heatValues && heatV === undefined
                const heatFill = !heatValues
                  ? '#B7C4D6'
                  : semDado
                  ? (noDataFill ?? '#F1F5F9')
                  : fxIdx >= 0
                  ? faixas![fxIdx].cor
                  : heatColorFn
                  ? heatColorFn(heatV ?? 0)
                  : heatMax > 0
                  ? heatColor(Math.log1p(heatV ?? 0) / Math.log1p(heatMax))
                  : '#B7C4D6'
                return (
                  <path
                    key={p.key + p.cx}
                    d={p.d}
                    fill={isSel ? (selectedFill ?? (heatValues && !semDado ? heatFill : GREEN)) : isHover && !realce ? '#8FA3C0' : dim ? '#D7DEE8' : heatFill}
                    stroke={isSel ? (selectedStroke ?? '#065F46') : semDado || dim ? '#B7C4D6' : '#FFFFFF'}
                    strokeWidth={isSel ? 1.4 : 0.5}
                    vectorEffect="non-scaling-stroke"
                    onClick={() => onSelectCity?.(p.name)}
                    onMouseEnter={() => { setHovered(p.key); hoverStore?.set(p.name) }}
                    onMouseMove={realce ? (e) => {
                      const box = boxRef.current
                      if (!box) return
                      // mesmo cálculo com o wrapper de escala (AutoZoom): rect e clientX vêm escalados, offsetWidth não
                      const r = box.getBoundingClientRect(), k = r.width / (box.offsetWidth || 1) || 1
                      setMouse({ x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k })
                    } : undefined}
                    onMouseLeave={() => { setHovered(h => (h === p.key ? null : h)); if (realce) setMouse(null); hoverStore?.set(null) }}
                    style={{ transition: 'fill .25s', cursor: onSelectCity ? 'pointer' : 'default' }}
                    aria-label={heatV !== undefined ? `${p.name} — ${fmtHeatValue(heatV)}` : p.name}
                  >
                    {/* tooltip nativo só sem `realce`: com ele (padrão) o tooltip moderno já mostra o mesmo e os dois apareciam juntos */}
                    {!realce && <title>{heatV !== undefined ? `${p.name} — ${fmtHeatValue(heatV)}` : p.name}</title>}
                  </path>
                )
              })}
            </g>
            {/* município sob o mouse: desenhado por cima de todos (o contorno não é coberto pelos vizinhos), clareado, com borda escura e sombra */}
            {realce && hoveredPath && !(selected && hoveredPath.key === selected.key) && (
              <path d={hoveredPath.d} fill="rgba(255,255,255,.16)" stroke="#0F2347" strokeWidth={1.8} strokeLinejoin="round" vectorEffect="non-scaling-stroke"
                style={{ pointerEvents: 'none', filter: 'drop-shadow(0 2px 4px rgba(15,35,71,.45))' }} />
            )}
            {realce && hoverStore && <RealceExterno store={hoverStore} paths={paths} selecionado={selected?.key} localAtivo={!!hovered} />}
          </svg>
        )}
        {/* eslint-disable-next-line react-hooks/refs -- tooltip usa os valores congelados (ref) e a caixa medida no DOM */}
        {realce && hoveredPath && mouse && (() => {
          const boxW = boxRef.current?.offsetWidth ?? 0, boxH = boxRef.current?.offsetHeight ?? 0
          const v = heatValues?.[hoveredPath.key]
          // à direita/abaixo do cursor; se não cabe, vira pro outro lado; nunca passa da caixa (margem de 4px)
          let left = mouse.x + 12
          if (left + tip.w > boxW) left = mouse.x - 12 - tip.w
          left = Math.max(4, Math.min(left, boxW - tip.w - 4))
          let top = mouse.y + 12
          if (top + tip.h > boxH) top = mouse.y - 12 - tip.h
          top = Math.max(4, Math.min(top, boxH - tip.h - 4))
          return (
            <div ref={tipRef} className="absolute z-20 pointer-events-none rounded-md px-2 py-1 shadow-elev-2 text-white whitespace-nowrap"
              style={{ left, top, background: 'rgba(15,35,71,.92)', fontSize: 11, lineHeight: '15px' }}>
              <b style={{ letterSpacing: '0.04em' }} className="uppercase">{hoveredPath.name}</b>
              {v !== undefined && <span style={{ marginLeft: 6, opacity: 0.9 }}>{fmtHeatValue(v)}</span>}
            </div>
          )
        })()}
        {/* eslint-disable-next-line react-hooks/refs -- faixas clicáveis contam sobre os valores congelados (ref) */}
        {faixas && heatValues && (
          <div className="absolute bottom-2 inset-x-0 z-10 flex flex-wrap items-center justify-center gap-1.5 px-2">
            {/* eslint-disable-next-line react-hooks/refs -- contagem por faixa sobre os valores congelados (ref) */}
            {faixas.map((f, i) => {
              const n = Object.values(heatValues).filter(v => f.test(v)).length
              const on = faixaAtiva === i
              return (
                <button key={f.label} onClick={() => setFaixaAtiva(a => (a === i ? null : i))} title={on ? 'Mostrar todas as faixas' : `Destacar só: ${f.label}`}
                  className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-[3px] text-[11px] font-bold transition-colors"
                  style={on ? { background: '#27487D', borderColor: '#27487D', color: '#fff' } : { background: 'rgba(255,255,255,.92)', borderColor: '#E7E2D6', color: '#4a5b75' }}>
                  <i className="block w-2.5 h-2.5 rounded-full" style={{ background: f.cor }} />{f.label} <b style={{ color: on ? '#fff' : '#14233C' }}>{n}</b>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* rótulo da cidade sob o cursor (ou selecionada) — fora do mapa, não sobreposto.
          Altura FIXA com as 2 linhas sempre presentes (mesmo vazias) — senão o rótulo
          cresce/encolhe conforme passa o mouse (0/1/2 linhas) e empurra a área do SVG
          logo acima, fazendo o mapa "tremer" a cada troca de cidade. */}
      <div className="relative z-10 shrink-0 flex flex-col items-center justify-center pointer-events-none" style={{ height: 42 }}>
        <span style={{ fontSize: 12, lineHeight: '15px', color: NAVY2, fontWeight: 800, letterSpacing: '0.06em' }} className="uppercase">
          {hoveredPath ? hoveredPath.name : selected ? selected.name : ' '}
        </span>
        <span style={{ fontSize: 12, lineHeight: '15px', color: '#334155', fontWeight: 700, marginTop: 2 }}>
          {/* eslint-disable-next-line react-hooks/refs -- rótulo inferior lê os valores congelados (ref) */}
          {(hoveredPath ?? selected) && heatValues?.[(hoveredPath ?? selected)!.key] !== undefined ? fmtHeatValue(heatValues[(hoveredPath ?? selected)!.key]) : ' '}
        </span>
      </div>
      <div className="relative z-10 shrink-0 h-1 rounded-b-xl"
        style={{ background: `linear-gradient(90deg, ${GREEN}, ${NAVY2})` }} />
    </div>
  )
}

/* Modo Anônimo (src/lib/anonimo.ts): Piauí inteiro em cor neutra — sem cidade destacada, zoom, calor nem hover (qualquer um deles denunciaria o município). */
export default function PiauiMap(props: ComponentProps<typeof PiauiMapInner>) {
  if (!isAnonimo()) return <PiauiMapInner {...props} />
  return <PiauiMapInner fundo={props.fundo} noDataFill={props.noDataFill} realce={false} />
}
