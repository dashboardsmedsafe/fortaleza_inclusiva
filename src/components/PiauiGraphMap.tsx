'use client'

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { norm } from './PiauiMap'

/* Silhueta do Piauí como grafo — contorno real do estado + conexões que
   seguem a divisa municipal real: cada aresta entre 2 municípios vizinhos
   é a própria linha de fronteira compartilhada entre eles (não uma reta
   artificial centróide-a-centróide), com um "sinal" percorrendo essa linha.
   Puramente decorativo (tela de login). */

interface Feature {
  properties: { NM_MUN: string }
  geometry: { type: 'Polygon' | 'MultiPolygon'; coordinates: number[][][] | number[][][][] }
}
interface GeoJSON { features: Feature[] }

const W = 660
const H = 800
const SAMPLE_EVERY = 1   // todos os municípios como nó

interface Pt { x: number; y: number }
type LonLat = [number, number]

function centroid(f: Feature): LonLat {
  let sx = 0, sy = 0, n = 0
  const polys = f.geometry.type === 'Polygon'
    ? [f.geometry.coordinates as number[][][]]
    : (f.geometry.coordinates as number[][][][])
  for (const poly of polys) for (const ring of poly) for (const [lon, lat] of ring) { sx += lon; sy += lat; n++ }
  return n ? [sx / n, sy / n] : [0, 0]
}

/* Toda aresta de todo polígono municipal, indexada por par de municípios que
   a usam. Usada por 2 municípios = trecho de fronteira interna entre eles.
   Usada por 1 só = trecho de borda externa do estado. */
function collectEdges(features: Feature[]) {
  const key = ([lon, lat]: number[]) => `${lon.toFixed(5)},${lat.toFixed(5)}`
  const counts = new Map<string, { a: LonLat; b: LonLat; munis: number[] }>()

  features.forEach((f, fi) => {
    const polys = f.geometry.type === 'Polygon'
      ? [f.geometry.coordinates as number[][][]]
      : (f.geometry.coordinates as number[][][][])
    for (const poly of polys) for (const ring of poly) {
      for (let i = 0; i < ring.length - 1; i++) {
        const a = ring[i] as LonLat, b = ring[i + 1] as LonLat
        const ka = key(a), kb = key(b)
        const edgeKey = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`
        const entry = counts.get(edgeKey)
        if (entry) { if (!entry.munis.includes(fi)) entry.munis.push(fi) }
        else counts.set(edgeKey, { a, b, munis: [fi] })
      }
    }
  })

  const border: [LonLat, LonLat][] = []
  const pairSegments = new Map<string, [LonLat, LonLat][]>()
  for (const { a, b, munis } of counts.values()) {
    if (munis.length === 1) border.push([a, b])
    else if (munis.length === 2) {
      const [i, j] = munis[0] < munis[1] ? munis : [munis[1], munis[0]]
      const pairKey = `${i}-${j}`
      const arr = pairSegments.get(pairKey)
      if (arr) arr.push([a, b]); else pairSegments.set(pairKey, [[a, b]])
    }
  }
  return { border, pairSegments }
}

/* Encadeia segmentos soltos (não ordenados) em polilinhas contínuas —
   caminhada gulosa a partir de pontas (grau ímpar), cobrindo TODOS os
   segmentos (uma fronteira compartilhada pode ter mais de um trecho
   separado). */
function chainSegments(segments: [LonLat, LonLat][]): LonLat[][] {
  const key = ([lon, lat]: LonLat) => `${lon.toFixed(5)},${lat.toFixed(5)}`
  const adj = new Map<string, { pt: LonLat; edges: Set<string> }>()
  const edgeUsed = new Set<string>()
  const edgeId = (k1: string, k2: string) => (k1 < k2 ? `${k1}|${k2}` : `${k2}|${k1}`)

  for (const [a, b] of segments) {
    const ka = key(a), kb = key(b)
    if (!adj.has(ka)) adj.set(ka, { pt: a, edges: new Set() })
    if (!adj.has(kb)) adj.set(kb, { pt: b, edges: new Set() })
    const id = edgeId(ka, kb)
    adj.get(ka)!.edges.add(id)
    adj.get(kb)!.edges.add(id)
  }

  const walk = (startKey: string): LonLat[] => {
    let curKey = startKey
    const path: LonLat[] = [adj.get(curKey)!.pt]
    while (true) {
      const node = adj.get(curKey)!
      const nextEdge = [...node.edges].find(id => !edgeUsed.has(id))
      if (!nextEdge) break
      edgeUsed.add(nextEdge)
      const [k1, k2] = nextEdge.split('|')
      const nextKey = k1 === curKey ? k2 : k1
      const nextNode = adj.get(nextKey)
      if (!nextNode) break
      path.push(nextNode.pt)
      curKey = nextKey
    }
    return path
  }

  const chains: LonLat[][] = []
  for (const [k, v] of adj) if (v.edges.size === 1 && [...v.edges].some(id => !edgeUsed.has(id))) chains.push(walk(k))
  for (const [k, v] of adj) if ([...v.edges].some(id => !edgeUsed.has(id))) chains.push(walk(k))
  return chains.filter(c => c.length >= 2)
}

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y)

/* Afasta nós redundantes: onde há muitos municípios pequenos e apertados,
   vários centróides caem quase no mesmo lugar — mantém só 1 por vizinhança. */
function thinNodes(nodes: Pt[], minDist: number): Pt[] {
  const kept: Pt[] = []
  for (const n of nodes) if (!kept.some(k => dist(k, n) < minDist)) kept.push(n)
  return kept
}

/* Onde o município é grande (poucas fronteiras, linhas longas — tipicamente
   norte do estado), a conexão fica "vazia" — insere pontos extras ao longo
   dela pra equilibrar a densidade com as áreas de municípios pequenos. */
function densifyChain(chain: Pt[], threshold: number, spacing: number): Pt[] {
  const extra: Pt[] = []
  for (let i = 0; i < chain.length - 1; i++) {
    const a = chain[i], b = chain[i + 1]
    const len = dist(a, b)
    if (len <= threshold) continue
    const steps = Math.floor(len / spacing)
    for (let k = 1; k <= steps; k++) {
      const t = k / (steps + 1)
      extra.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
    }
  }
  return extra
}

function buildGraph(features: Feature[], territoryOf?: Record<string, number>) {
  const { border, pairSegments } = collectEdges(features)

  const raw = features.map(centroid)
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const [lon, lat] of raw) {
    if (lon < minX) minX = lon; if (lon > maxX) maxX = lon
    if (lat < minY) minY = lat; if (lat > maxY) maxY = lat
  }
  const spanX = maxX - minX, spanY = maxY - minY
  const pad = 20
  const s = Math.min((W - pad * 2) / spanX, (H - pad * 2) / spanY)
  const ox = (W - spanX * s) / 2, oy = (H - spanY * s) / 2
  const project = ([lon, lat]: LonLat): Pt => ({ x: ox + (lon - minX) * s, y: oy + (maxY - lat) * s })

  const sampled = new Set(features.map((_, i) => i).filter(i => i % SAMPLE_EVERY === 0))
  const centroidNodes: Pt[] = [...sampled].map(i => project(raw[i]))

  const connections: Pt[][] = []
  for (const [pairKey, segs] of pairSegments) {
    const [i, j] = pairKey.split('-').map(Number)
    if (!sampled.has(i) || !sampled.has(j)) continue
    for (const chain of chainSegments(segs)) connections.push(chain.map(project))
  }

  const extraNodes = connections.flatMap(chain => densifyChain(chain, 55, 40))
  const nodes = [...thinNodes(centroidNodes, 12), ...extraNodes]

  /* silhueta preenchível do estado (1 subpath fechado por polígono municipal) —
     mesma técnica de buildPaths em PiauiMap.tsx, projetada com o project() daqui
     (escala/viewBox diferentes dos do PiauiMap, não dá pra reaproveitar o path pronto).
     Aproveita a mesma volta pra guardar o bbox projetado de cada município (zoom por território/cidade). */
  const fillParts: string[] = []
  const bboxes: [number, number, number, number][] = features.map(f => {
    const polys = f.geometry.type === 'Polygon'
      ? [f.geometry.coordinates as number[][][]]
      : (f.geometry.coordinates as number[][][][])
    let d = ''
    let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity
    for (const poly of polys) for (const ring of poly) {
      ring.forEach(([lon, lat], i) => {
        const p = project([lon, lat])
        if (p.x < bx0) bx0 = p.x; if (p.x > bx1) bx1 = p.x
        if (p.y < by0) by0 = p.y; if (p.y > by1) by1 = p.y
        d += (i === 0 ? 'M' : 'L') + p.x.toFixed(1) + ' ' + p.y.toFixed(1)
      })
      d += 'Z'
    }
    fillParts.push(d)
    return [bx0, by0, bx1 - bx0, by1 - by0]
  })
  const fillD = fillParts.join('')

  /* 1 nó por município (não afinado — precisa de todos pra hover/tooltip
     acertarem a cidade certa), separado dos nós puramente decorativos acima. */
  const cityNodes = features.map((f, i) => ({
    name: f.properties.NM_MUN,
    key: norm(f.properties.NM_MUN),
    pt: project(raw[i]),
    bbox: bboxes[i],
    fillD: fillParts[i],
  }))

  /* divisas de território: trecho de fronteira municipal cujos 2 municípios
     vizinhos pertencem a territórios diferentes — mesmos segmentos de
     pairSegments, filtrados e reencadeados num traçado próprio (não é o
     mesmo desenho das linhas internas de connections). */
  const territoryBorder: Pt[][] = []
  if (territoryOf) {
    const territoryIndex = features.map(f => territoryOf[norm(f.properties.NM_MUN)])
    const territorySegs: [LonLat, LonLat][] = []
    for (const [pairKey, segs] of pairSegments) {
      const [i, j] = pairKey.split('-').map(Number)
      const ti = territoryIndex[i], tj = territoryIndex[j]
      if (ti !== undefined && tj !== undefined && ti !== tj) territorySegs.push(...segs)
    }
    for (const chain of chainSegments(territorySegs)) territoryBorder.push(chain.map(project))
  }

  return { nodes, connections, cityNodes, fillD, territoryBorder, border: border.map(([a, b]) => [project(a), project(b)] as [Pt, Pt]) }
}

const DOT_COLORS = ['#10956d', '#f0a92e', '#9d4cb3', '#ed4da3', '#1f7a8c']
const pathD = (pts: Pt[]) => `M${pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('L')}`

/* Zoom por grupo de municípios (ex.: território selecionado) — mesma técnica de PiauiMap.tsx,
   adaptada ao viewBox W×H deste componente. */
type VB = [number, number, number, number]
const FULL_VB: VB = [0, 0, W, H]

function unionBbox(list: [number, number, number, number][]): [number, number, number, number] | undefined {
  if (!list.length) return undefined
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const [bx, by, bw, bh] of list) {
    if (bx < minX) minX = bx
    if (by < minY) minY = by
    if (bx + bw > maxX) maxX = bx + bw
    if (by + bh > maxY) maxY = by + bh
  }
  return [minX, minY, maxX - minX, maxY - minY]
}

function fitVB([bx, by, bw, bh]: [number, number, number, number], fator = 1.7): VB {
  const aspect = W / H
  let w = bw, h = bh
  if (w / h > aspect) h = w / aspect
  else w = h * aspect
  w *= fator; h *= fator
  const minW = W * 0.14, minH = H * 0.14
  if (w < minW) { w = minW; h = w / aspect }
  if (h < minH) { h = minH; w = h * aspect }
  const cx = bx + bw / 2, cy = by + bh / 2
  return [cx - w / 2, cy - h / 2, w, h]
}

/* variant "dark" = original (painel escuro do login), "light" = versão apagada
   pra fundo claro (ex.: tela do chat) — mesmas linhas/pontos, cores diferentes.
   fill = ocupa 100% do container (cover), em vez do tamanho fixo W×H do login. */
const VARIANTS = {
  dark: { border: 'rgba(255,255,255,.28)', line: 'rgba(255,255,255,.12)', node: 'rgba(255,255,255,.75)', dotOpacity: 1, dur: null },
  /* dur fixo (não varia por índice) — todas as esferas na mesma velocidade, bem lenta */
  light: { border: 'rgba(15,38,71,.10)', line: 'rgba(15,38,71,.06)', node: 'rgba(15,38,71,.16)', dotOpacity: 0.45, dur: 14 },
}

interface HubSpec {
  icon: React.ReactNode
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'left' | 'right'
  color?: string
  /** Tamanho (px, no espaço do viewBox) do ícone — ajusta junto o raio do círculo ao redor. Padrão 18. */
  size?: number
  /** Posição exata como fração do canvas (0..1, 0..1) — quando presente, sobrepõe `position`. */
  at?: [number, number]
}

export default function PiauiGraphMap({
  className, variant = 'dark', fill = false, fillMode = 'cover', highlightCity, highlightColor, heatValues, heatValueFormatter,
  pulseCities, pulseColor, pulseStrokeColor, hub, showDots = true, borderColor, lineColor, fillColor,
  territoryOf, territoryBorderColor, zoomCities, realce = false, cityInfo, justo = false, destaqueCities, destaqueColor, apagadoColor = '#A8B3C4',
}: {
  className?: string
  variant?: 'dark' | 'light'
  fill?: boolean
  /** Só com fill: 'cover' (recorta as bordas p/ preencher, comportamento original) ou 'contain' (nunca corta, pode sobrar margem). */
  fillMode?: 'cover' | 'contain'
  /** Nome do município a destacar agora (tour automático) — mesmo padrão de norm() do PiauiMap. */
  highlightCity?: string
  highlightColor?: string
  /** Valor real por município (chave = norm(NM_MUN)) — some no tooltip de cada nó e no rótulo do destaque. */
  heatValues?: Record<string, number>
  heatValueFormatter?: (v: number) => string
  /** Cidades com esfera pulsante fixa (não é o tour automático de highlightCity) — ex.: cidades com integração finalizada. */
  pulseCities?: string[]
  pulseColor?: string
  /** Cor da divisa entre municípios de pulseCities (mantém a divisa visível mesmo entre 2 vizinhos). Padrão branco. */
  pulseStrokeColor?: string
  /** Ícone fixo num canto do canvas, ligado por linhas pontilhadas a cada cidade de pulseCities. */
  hub?: HubSpec
  /** false = esconde os nós/esferas decorativos (de todo município) — sobra só o traçado + as esferas de pulseCities. */
  showDots?: boolean
  /** Sobrescreve a cor do contorno do estado/traçado interno sem afetar as outras telas que usam este componente. */
  borderColor?: string
  lineColor?: string
  /** Preenche a silhueta do estado com uma cor sólida/translúcida (por trás de tudo — traçado, esferas, hub). */
  fillColor?: string
  /** Mapa norm(nome do município) → id do território — quando presente, desenha as divisas entre territórios num traçado próprio. */
  territoryOf?: Record<string, number>
  territoryBorderColor?: string
  /** Lista de cidades pra dar zoom (ex.: cidades do território selecionado) — sem isso, mostra o estado inteiro. */
  zoomCities?: string[]
  /** Mesmo efeito dos outros mapas (PiauiMap): sombra sob o estado (elevação), município sob o mouse com contorno claro + sombra e balão com o nome.
   *  Só com `fill` (o balão se posiciona no pai, que precisa ser `relative`). Desligado por padrão — login/apresentação continuam decorativos. */
  realce?: boolean
  /** Texto extra no balão do município (chave = norm(NM_MUN)), ex.: situação da integração. */
  cityInfo?: Record<string, string>
  /** Enquadra o estado rente à silhueta (sem a margem folgada do enquadramento original) e dá zoom de território com menos folga — o mapa fica maior no mesmo espaço. */
  justo?: boolean
  /** Filtro ativo: só estes municípios ficam coloridos (`destaqueColor`, senão `fillColor`); os demais ficam em `apagadoColor` (cinza).
   *  `undefined` = sem filtro (mapa normal); lista vazia = nenhum município no filtro (tudo cinza). */
  destaqueCities?: string[]
  destaqueColor?: string
  apagadoColor?: string
}) {
  const [geo, setGeo] = useState<GeoJSON | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const [mouse, setMouse] = useState<{ x: number; y: number } | null>(null) // cursor na caixa do mapa (só com `realce`)
  // tamanho REAL do balão, medido antes de pintar, pra mantê-lo dentro da caixa (mesma técnica do PiauiMap)
  const tipRef = useRef<HTMLDivElement>(null)
  const [tip, setTip] = useState({ w: 0, h: 0 })
  const tipVisivel = !!(hovered && mouse)
  useLayoutEffect(() => {
    const el = tipRef.current
    if (el) setTip(t => (t.w === el.offsetWidth && t.h === el.offsetHeight ? t : { w: el.offsetWidth, h: el.offsetHeight }))
  }, [hovered, tipVisivel])
  const svgRef = useRef<SVGSVGElement>(null)
  const [vb, setVb] = useState<VB>(FULL_VB)
  const vbRef = useRef<VB>(FULL_VB)
  const rafRef = useRef<number | undefined>(undefined)
  const c = VARIANTS[variant]
  const accent = highlightColor ?? '#35d399'
  const fmt = heatValueFormatter ?? ((v: number) => v.toLocaleString('pt-BR'))
  const pulseC = pulseColor ?? accent
  const strokeBorder = borderColor ?? c.border
  const strokeLine = lineColor ?? c.line

  useEffect(() => {
    let alive = true
    fetch('/pi-municipios.geojson')
      .then(r => (r.ok ? r.json() : null))
      .then((d: GeoJSON | null) => { if (alive && d) setGeo(d) })
      .catch(() => {})
    return () => { alive = false }
  }, [])

  const graph = useMemo(() => (geo ? buildGraph(geo.features, territoryOf) : null), [geo, territoryOf])

  const zoomKeys = useMemo(() => new Set((zoomCities ?? []).map(norm)), [zoomCities])
  const zoomBbox = useMemo(
    () => (graph && zoomKeys.size ? unionBbox(graph.cityNodes.filter(n => zoomKeys.has(n.key)).map(n => n.bbox)) : undefined),
    [graph, zoomKeys],
  )

  // estado inteiro rente à silhueta: união dos municípios + 2,5% de folga (sombra/contorno não podem cortar)
  const fullVb = useMemo<VB>(() => {
    const b = justo && graph ? unionBbox(graph.cityNodes.map(n => n.bbox)) : undefined
    if (!b) return FULL_VB
    const m = Math.max(b[2], b[3]) * 0.025
    return [b[0] - m, b[1] - m, b[2] + m * 2, b[3] + m * 2]
  }, [justo, graph])

  /* anima o viewBox (zoom) do estado atual até o alvo — mesma técnica de PiauiMap.tsx */
  useEffect(() => {
    const target: VB = zoomBbox ? fitVB(zoomBbox, justo ? 1.35 : 1.7) : fullVb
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
  }, [zoomBbox, fullVb, justo])

  if (!graph) return null
  const borderD = graph.border.map(([a, b]) => pathD([a, b])).join('')
  const highlightKey = highlightCity ? norm(highlightCity) : null
  const highlightNode = highlightKey ? graph.cityNodes.find(n => n.key === highlightKey) : undefined
  const highlightValue = highlightNode && heatValues ? heatValues[highlightNode.key] : undefined
  const labelRight = !!highlightNode && highlightNode.pt.x > W - 140
  const labelText = highlightNode ? `${highlightNode.name}${highlightValue !== undefined ? ` — ${fmt(highlightValue)}` : ''}` : ''

  const destaqueSet = destaqueCities ? new Set(destaqueCities.map(norm)) : null
  const pulseKeys = new Set((pulseCities ?? []).map(norm))
  const pulseNodes = pulseKeys.size ? graph.cityNodes.filter(n => pulseKeys.has(n.key)) : []
  const hubSize = hub?.size ?? 18
  const hubBox = hubSize + 16
  const hubPad = hubBox / 2 + 10
  const hubPos = hub?.position ?? 'top-right'
  const hubX = hub?.at ? hub.at[0] * W : hubPos.includes('right') ? W - hubPad : hubPad
  const hubY = hub?.at ? hub.at[1] * H : hubPos === 'left' || hubPos === 'right' ? H / 2 : hubPos.includes('bottom') ? H - hubPad : hubPad
  const hubColor = hub?.color ?? pulseC

  const hoveredNode = realce && hovered ? graph.cityNodes.find(n => n.key === hovered) : undefined
  // eslint-disable-next-line react-hooks/refs -- mede o container pai no DOM para posicionar o tooltip
  const box = svgRef.current?.parentElement
  // eslint-disable-next-line react-hooks/refs -- posição do tooltip usa a medida do container pai no momento do hover
  const tipEl = realce && hoveredNode && mouse && box ? (() => {
    const boxW = box.offsetWidth, boxH = box.offsetHeight
    let left = mouse.x + 12
    if (left + tip.w > boxW) left = mouse.x - 12 - tip.w
    left = Math.max(4, Math.min(left, boxW - tip.w - 4))
    let top = mouse.y + 12
    if (top + tip.h > boxH) top = mouse.y - 12 - tip.h
    top = Math.max(4, Math.min(top, boxH - tip.h - 4))
    const info = cityInfo?.[hoveredNode.key], v = heatValues?.[hoveredNode.key]
    return (
      <div ref={tipRef} className="absolute z-20 pointer-events-none rounded-md px-2 py-1 shadow-elev-2 text-white whitespace-nowrap"
        style={{ left, top, background: 'rgba(15,35,71,.92)', fontSize: 11, lineHeight: '15px' }}>
        <b style={{ letterSpacing: '0.04em' }} className="uppercase">{hoveredNode.name}</b>
        {info && <span style={{ marginLeft: 6, opacity: 0.9 }}>{info}</span>}
        {v !== undefined && <span style={{ marginLeft: 6, opacity: 0.9 }}>{fmt(v)}</span>}
      </div>
    )
  })() : null

  return (
    <>
    <svg
      ref={svgRef}
      viewBox={vb.map(n => n.toFixed(1)).join(' ')}
      width={fill ? '100%' : W}
      height={fill ? '100%' : H}
      preserveAspectRatio={fill ? (fillMode === 'contain' ? 'xMidYMid meet' : 'xMidYMid slice') : undefined}
      className={className}
      style={fill ? { position: 'absolute', inset: 0, pointerEvents: 'none' } : { overflow: 'visible' }}
    >
      {/* com `realce`: sombra sob a silhueta (elevação), igual aos outros mapas */}
      <g style={realce ? { filter: 'drop-shadow(0 5px 8px rgba(15,35,71,.30))' } : undefined}>
      {fillColor && !destaqueSet && <path d={graph.fillD} fill={fillColor} stroke="none" fillRule="nonzero" />}
      {fillColor && destaqueSet && (
        <>
          <path d={graph.cityNodes.filter(n => !destaqueSet.has(n.key)).map(n => n.fillD).join('')} fill={apagadoColor} stroke="none" fillRule="nonzero" />
          <path d={graph.cityNodes.filter(n => destaqueSet.has(n.key)).map(n => n.fillD).join('')} fill={destaqueColor ?? fillColor} stroke="none" fillRule="nonzero" />
        </>
      )}
      {pulseNodes.length > 0 && (
        // stroke aqui (não "none") pra manter a divisa visível mesmo entre 2 cidades verdes vizinhas —
        // o SVG traça o contorno de cada subpath (1 por município) mesmo com os fills encostados.
        // Tracejado fino (não sólido) pra não parecer a mesma linha de divisa de território.
        <path d={pulseNodes.map(n => n.fillD).join('')} fill={pulseC} stroke={pulseStrokeColor ?? '#ffffff'} strokeWidth={0.6} strokeDasharray="2 1.5" strokeLinejoin="round" fillRule="nonzero" />
      )}
      </g>
      <path d={borderD} fill="none" stroke={strokeBorder} strokeWidth={1} strokeLinejoin="round" strokeLinecap="round" />
      {graph.territoryBorder.map((pts, i) => (
        <path key={`terr-${i}`} d={pathD(pts)} fill="none" stroke={territoryBorderColor ?? '#ffffff'} strokeWidth={1.2} strokeLinejoin="round" strokeLinecap="round" opacity={0.85} />
      ))}
      {graph.connections.map((pts, i) => {
        const d = pathD(pts)
        const dur = c.dur ?? 3 + (i % 9) * 0.6
        const delay = (i % 17) * 0.25
        return (
          <g key={i}>
            <path d={d} fill="none" stroke={strokeLine} strokeWidth={0.75} strokeLinejoin="round" />
            {showDots && (
              <circle r={1.7} fill={DOT_COLORS[i % DOT_COLORS.length]} opacity={c.dotOpacity}>
                <animateMotion dur={`${dur}s`} begin={`${delay}s`} repeatCount="indefinite" path={d} rotate="auto" />
                <animate attributeName="opacity" values={`0;${c.dotOpacity};${c.dotOpacity};0`} keyTimes="0;0.1;0.9;1"
                  dur={`${dur}s`} begin={`${delay}s`} repeatCount="indefinite" />
              </circle>
            )}
          </g>
        )
      })}
      {showDots && graph.nodes.map((n, i) => (
        <circle key={i} cx={n.x} cy={n.y} r={2.1} fill={c.node} />
      ))}

      {/* alvos de hover por município — invisíveis, só pra tooltip nativo (funciona mesmo com o
          svg pai em pointerEvents:none no modo fill). */}
      <g style={{ pointerEvents: 'auto' }}>
        {realce
          ? graph.cityNodes.map(n => (
              <path key={n.key} d={n.fillD} fill="transparent" style={{ cursor: 'default' }}
                onMouseEnter={() => setHovered(n.key)}
                onMouseMove={e => {
                  const b = svgRef.current?.parentElement
                  if (!b) return
                  // rect e clientX vêm escalados sob o AutoZoom (transform: scale), offsetWidth não
                  const r = b.getBoundingClientRect(), k = r.width / (b.offsetWidth || 1) || 1
                  setMouse({ x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k })
                }}
                onMouseLeave={() => { setHovered(h => (h === n.key ? null : h)); setMouse(null) }} />
            ))
          : graph.cityNodes.map(n => (
              <circle key={n.key} cx={n.pt.x} cy={n.pt.y} r={9} fill="transparent" style={{ cursor: 'default' }}>
                <title>{n.name}{heatValues?.[n.key] !== undefined ? ` — ${fmt(heatValues[n.key])}` : ''}</title>
              </circle>
            ))}
      </g>

      {pulseNodes.length > 0 && (
        <g style={{ pointerEvents: 'none' }}>
          {hub && pulseNodes.map((n, i) => {
            // curva suave (bezier quadrática) em vez de reta — desvia perpendicular à linha
            // hub→cidade, alternando de lado a cada cidade pra não parecerem um leque só de um lado.
            const dx = n.pt.x - hubX, dy = n.pt.y - hubY
            const len = Math.hypot(dx, dy) || 1
            const bow = Math.min(60, len * 0.18) * (i % 2 === 0 ? 1 : -1)
            const mx = (hubX + n.pt.x) / 2 + (-dy / len) * bow
            const my = (hubY + n.pt.y) / 2 + (dx / len) * bow
            return (
              <path
                key={`hub-line-${n.key}`}
                d={`M${hubX},${hubY} Q${mx},${my} ${n.pt.x},${n.pt.y}`}
                fill="none"
                stroke={pulseC} strokeWidth={2} strokeDasharray="4 3" opacity={0.55}
              >
                <animate attributeName="opacity" values="0.25;0.65;0.25" dur="3s" begin={`${(i % 7) * 0.2}s`} repeatCount="indefinite" />
              </path>
            )
          })}
          {hub && (
            <g>
              <rect x={hubX - hubBox / 2} y={hubY - hubBox / 2} width={hubBox} height={hubBox} rx={10} fill="#ffffff" stroke={hubColor} strokeWidth={4} />
              <g transform={`translate(${hubX - hubSize / 2}, ${hubY - hubSize / 2})`}>{hub.icon}</g>
            </g>
          )}
        </g>
      )}

      {hoveredNode && (
        <path d={hoveredNode.fillD} fill="rgba(255,255,255,.22)" stroke="#FFFFFF" strokeWidth={1.8} strokeLinejoin="round" vectorEffect="non-scaling-stroke"
          style={{ pointerEvents: 'none', filter: 'drop-shadow(0 2px 4px rgba(15,35,71,.55))' }} />
      )}

      {highlightNode && (
        <g style={{ pointerEvents: 'none' }}>
          <circle cx={highlightNode.pt.x} cy={highlightNode.pt.y} r={5} fill="none" stroke={accent} strokeWidth={1.5} opacity={0.9}>
            <animate attributeName="r" values="5;13;5" dur="2.2s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.9;0;0.9" dur="2.2s" repeatCount="indefinite" />
          </circle>
          <circle cx={highlightNode.pt.x} cy={highlightNode.pt.y} r={3.5} fill={accent} />
          <text
            x={highlightNode.pt.x + (labelRight ? -10 : 10)}
            y={highlightNode.pt.y - 10}
            textAnchor={labelRight ? 'end' : 'start'}
            fontSize={12}
            fontWeight={700}
            fill={variant === 'dark' ? '#eaf1fb' : '#0f2647'}
            style={{ paintOrder: 'stroke', stroke: variant === 'dark' ? '#0a1730' : '#ffffff', strokeWidth: 4, strokeLinejoin: 'round' }}
          >
            {labelText}
          </text>
        </g>
      )}
    </svg>
    {tipEl}
    </>
  )
}
