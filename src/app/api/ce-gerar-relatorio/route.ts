import { NextResponse } from 'next/server'
import { readFileSync } from 'fs'
import path from 'path'
import { buildCePresentation } from '@/lib/presentationTemplate'
import { buildCeSlidesHtml } from '@/lib/presentationHtml'
import { buildCeReportHtml, type CeReportData, type ReportNarrative, type ReportVacinaGrupo } from '@/lib/reportTemplate'
import { BR_MAT, BR_INF } from '@/lib/referenciasNacionais'

// Agrega os endpoints CE + IA — precisa de runtime Node e tempo.
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

/* Referências nacionais (DATASUS/SIM) — cards comparativos Brasil (ver src/lib/referenciasNacionais.ts) */

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/* eslint-disable @typescript-eslint/no-explicit-any */
type AnyObj = Record<string, any>
const num = (v: unknown) => (v == null || Number.isNaN(Number(v)) ? 0 : Number(v))

/* ── agrupamento de vacinas (mesma lógica do dashboard) ──────────────────── */
const VACINA_GRUPOS: { titulo: string; chaves: string[] }[] = [
  { titulo: 'Ao Nascer', chaves: ['bcg', 'hepatite b (< 30', 'hepatite b (<30', 'hepatite b (30'] },
  { titulo: 'Menores de 1 Ano de Idade', chaves: ['pneumo 10', 'polio injet', 'polio oral', 'febre amarela', 'rotav', 'rotavirus', 'penta (dtp', 'pentavalente', 'meningo c', 'dtp', 'poliomielite'] },
  { titulo: '1 Ano de Idade', chaves: ['varicela', 'hepatite a', 'triplice viral', 'tríplice viral', 'pneumo 10 (1', 'dtp (1', 'meningo c (1', 'meningo c (reforc', 'meningo c (reforç'] },
]
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '')

function agruparVacinas(vacMap: Record<string, number>): ReportVacinaGrupo[] {
  const grupos: ReportVacinaGrupo[] = VACINA_GRUPOS.map(g => ({ titulo: g.titulo, items: [] }))
  const usadas = new Set<string>()
  for (const grupo of grupos) {
    const def = VACINA_GRUPOS.find(g => g.titulo === grupo.titulo)!
    const entries = Object.entries(vacMap).sort(([a], [b]) => a.localeCompare(b))
    for (const [nome, pct] of entries) {
      if (usadas.has(nome)) continue
      if (def.chaves.some(c => norm(nome).includes(c))) {
        grupo.items.push({ label: nome, pct })
        usadas.add(nome)
      }
    }
  }
  const restantes = Object.entries(vacMap).filter(([n]) => !usadas.has(n)).sort(([a], [b]) => a.localeCompare(b))
  if (restantes.length) grupos.push({ titulo: 'Outras Vacinas', items: restantes.map(([label, pct]) => ({ label, pct })) })
  return grupos.filter(g => g.items.length > 0)
}

/** Texto fixo (resumo, notas, insights, carta), gerado uma vez e salvo em data/ce-narrativa.json — sem chamar IA a cada relatório. */
const narrativa = (): ReportNarrative => JSON.parse(readFileSync(path.join(process.cwd(), 'data', 'ce-narrativa.json'), 'utf-8'))

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const cidade = 'Fortaleza' // Painel Fortaleza Inclusiva: os dados do Ceará são só de Fortaleza
    const origin = new URL(req.url).origin
    const cidadeQs = cidade ? `&cidade=${encodeURIComponent(cidade)}` : ''
    const escopo: 'estadual' | 'municipal' = cidade ? 'municipal' : 'estadual'
    const local = cidade ?? 'Ceará'

    const j = async (path: string): Promise<AnyObj> => {
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          // Todas as rotas CE aqui já leem de cache JSON pré-agregado
          // (build-*-cache.js, atualizado no máximo 1x/dia) — reaproveita a
          // resposta por até 1h em vez de bater de novo a cada relatório.
          const r = await fetch(`${origin}${path}`, { next: { revalidate: 3600 } })
          if (r.ok) return await r.json()
          console.error(`[ce-gerar-relatorio] ${path} → HTTP ${r.status} (tentativa ${attempt})`)
        } catch (e) {
          console.error(`[ce-gerar-relatorio] ${path} falhou (tentativa ${attempt}):`, e)
        }
      }
      return {}
    }

    const [nasc, matMun, infMun, infNeo, infPos, cob] = await Promise.all([
      j(`/api/ce-nascidos-vivos-metrics?x=1${cidadeQs}`),
      j(`/api/ce-mortalidade-materna-metrics?x=1${cidadeQs}`),
      j(`/api/ce-mortalidade-infantil-metrics?grupo=Infantil${cidadeQs}`),
      j(`/api/ce-mortalidade-infantil-metrics?grupo=Neonatal${cidadeQs}`),
      j(`/api/ce-mortalidade-infantil-metrics?grupo=Pós-neonatal${cidadeQs}`),
      j(`/api/ce-cobertura-vacinal-metrics?vacina=BCG${cidadeQs}`),
    ])

    if (!nasc.porAno && !matMun.porAno && !infMun.porAno && !cob.vacinas) {
      return NextResponse.json({ error: 'Não foi possível carregar os dados do Ceará (fontes sem resposta). Tente novamente.' }, { status: 502 })
    }

    /* ── Mortalidade materna: tendência ─────────────────────────────────────── */
    const matArr: AnyObj[] = matMun.porAno ?? []
    let matTend: 'up' | 'down' | 'neutral' = 'neutral'
    let matTendLabel = 'Estável'
    if (matArr.length >= 2) {
      const first = num(matArr[0].taxa), last = num(matArr.at(-1)?.taxa)
      if (last > first * 1.05) { matTend = 'up'; matTendLabel = 'Crescente' }
      else if (last < first * 0.95) { matTend = 'down'; matTendLabel = 'Decrescente' }
    }

    /* ── Mortalidade infantil: tabela por grupo etário ──────────────────────── */
    const infRow = (label: string, r: AnyObj) => {
      const last = r.porAno?.at(-1) ?? {}
      const obitos = num(last.obitosTotais)
      const evitaveis = num(last.obitosEvitaveis)
      return { grupo: label, obitos, evitaveis, pctEvit: obitos ? evitaveis / obitos * 100 : 0 }
    }
    const infTable = [
      infRow('Neonatal (0–27 dias)', infNeo),
      infRow('Pós-neonatal (28d–1 ano)', infPos),
      infRow('Infantil (total < 1 ano)', infMun),
    ]

    /* ── Cobertura vacinal ──────────────────────────────────────────────────── */
    const vacMap: Record<string, number> = {}
    for (const [k, v] of Object.entries(cob.vacinas ?? {})) vacMap[k] = num(v)
    const vacinaGrupos = agruparVacinas(vacMap)
    const vacVals = Object.values(vacMap)
    const vacTotal = vacVals.length
    const vacAcima80 = vacVals.filter(v => v >= 80).length

    /* ── headers ────────────────────────────────────────────────────────────── */
    const now = new Date()
    const mesAno = `${cap(MESES[now.getMonth()])}/${now.getFullYear()}`
    const dataGeracao = now.toLocaleDateString('pt-BR')

    const data: CeReportData = {
      escopo, local, mesAno, dataGeracao,
      nascAnoRecente: num(nasc.anoRecente) || null,
      nascTotalRecente: num(nasc.totalRecente),
      nascVariacao: num(nasc.variacao),
      nascPorAno: (nasc.porAno ?? []).map((r: AnyObj) => ({ ano: num(r.ano), total: num(r.total) })),
      nascPorCidade: (nasc.porCidade ?? []).map((r: AnyObj) => ({ cidade: String(r.cidade), total: num(r.total) })),
      matAnoRecente: num(matMun.anoRecente) || null,
      matMun: num(matMun.taxa), matObitos: num(matMun.obitos), matBrasil: BR_MAT,
      matCeara: null,
      matTendencia: matTend, matTendLabel,
      matPorAno: (matMun.porAno ?? []).map((r: AnyObj) => ({ ano: num(r.ano), taxa: num(r.taxa), obitos: num(r.obitos) })),
      infAnoRecente: num(infMun.anoRecente) || null,
      infMun: num(infMun.taxaTotais), infBrasil: BR_INF, infCeara: null,
      infPorAno: (infMun.porAno ?? []).map((r: AnyObj) => ({ ano: num(r.ano), taxa: num(r.taxaTotais), obitos: num(r.obitosTotais) })),
      infTable,
      vacAno: num(cob.anoRecente) || '—',
      vacTotal,
      vacAcima80,
      vacinaGrupos,
    }

    const narrative = narrativa()
    if (searchParams.get('formato') === 'pptx') {
      const buf = (await buildCePresentation(data, narrative).write({ outputType: 'nodebuffer' })) as Buffer
      return new Response(buf as unknown as BodyInit, {
        headers: {
          'Content-Type': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
          'Content-Disposition': `attachment; filename="fortaleza-inclusiva-${norm(local).replace(/[^a-z0-9]+/g, '-')}.pptx"`,
          'Cache-Control': 'no-store',
        },
      })
    }
    if (searchParams.get('formato') === 'slides') return NextResponse.json({ html: buildCeSlidesHtml(data, narrative), municipio: local, escopo })
    const html = buildCeReportHtml(data, narrative)
    return NextResponse.json({ html, municipio: local, escopo })
  } catch (err) {
    console.error('[/api/ce-gerar-relatorio]', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Erro ao gerar relatório' }, { status: 500 })
  }
}
