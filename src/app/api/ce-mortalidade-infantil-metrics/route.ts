import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'
import { requirePageAccess } from '@/lib/page-access'

/**
 * Fonte: data/ce-mortalidade-infantil-cache.json, pré-agregado por
 * scripts/build-ce-mortalidade-infantil-cache.js. Atualize com:
 *   node --env-file=.env.local scripts/build-ce-mortalidade-infantil-cache.js
 */

const GRUPOS = ['Infantil', 'Neonatal', 'Pós-neonatal'] as const
type Grupo = typeof GRUPOS[number]

const CACHE_PATH = path.join(process.cwd(), 'data', 'ce-mortalidade-infantil-cache.json')

interface Row { grupo: string; ano: number; cidade: string; obitosTotais: number; obitosEvitaveis: number; nascidos: number }
interface Cache { generatedAt: string; rows: Row[] }

let cached: Cache | null = null
function loadCache(): Cache {
  if (cached) return cached
  cached = JSON.parse(fs.readFileSync(CACHE_PATH, 'utf-8')) as Cache
  return cached
}

const taxa = (obitos: number, nascidos: number, casas: number) => {
  // nascidos vem 1x por (grupo, ano, cidade) no cache (o /2 antigo compensava o JOIN duplicado do SQL do Postgres)
  const denom = nascidos
  return denom > 0 ? Math.round((obitos / denom) * 1000 * 10 ** casas) / 10 ** casas : null
}

export async function GET(req: Request) {
  const guard = await requirePageAccess(req, 'dashboard-apresentacao')
  if (guard instanceof NextResponse) return guard

  const { searchParams } = new URL(req.url)
  const grupoParam = searchParams.get('grupo') ?? 'Infantil'
  const grupo = (GRUPOS.includes(grupoParam as Grupo) ? grupoParam : 'Infantil') as Grupo
  const cidade = searchParams.get('cidade') ?? undefined

  try {
    const cache = loadCache()
    const rowsGrupo = cache.rows.filter(r => r.grupo === grupo && (!cidade || r.cidade === cidade))

    const porAnoMap = new Map<number, { obitosTotais: number; obitosEvitaveis: number; nascidos: number }>()
    for (const r of rowsGrupo) {
      const a = porAnoMap.get(r.ano) ?? { obitosTotais: 0, obitosEvitaveis: 0, nascidos: 0 }
      a.obitosTotais += r.obitosTotais
      a.obitosEvitaveis += r.obitosEvitaveis
      a.nascidos += r.nascidos
      porAnoMap.set(r.ano, a)
    }
    const porAno = [...porAnoMap.entries()]
      .sort(([a], [b]) => a - b)
      .map(([ano, a]) => ({
        ano,
        obitosTotais: a.obitosTotais,
        obitosEvitaveis: a.obitosEvitaveis,
        taxaTotais: taxa(a.obitosTotais, a.nascidos, 2) ?? 0,
        taxaEvitaveis: taxa(a.obitosEvitaveis, a.nascidos, 2) ?? 0,
      }))

    let porCidade: { cidade: string; obitosTotais: number; obitosEvitaveis: number; taxaTotais: number; taxaEvitaveis: number }[] = []
    if (!cidade) {
      const anoMax = Math.max(...cache.rows.filter(r => r.grupo === grupo).map(r => r.ano), -Infinity)
      const porCidadeMap = new Map<string, { obitosTotais: number; obitosEvitaveis: number; nascidos: number }>()
      for (const r of cache.rows) {
        if (r.grupo !== grupo || r.ano !== anoMax) continue
        if (r.cidade.toLowerCase().includes('indefinido')) continue
        const a = porCidadeMap.get(r.cidade) ?? { obitosTotais: 0, obitosEvitaveis: 0, nascidos: 0 }
        a.obitosTotais += r.obitosTotais
        a.obitosEvitaveis += r.obitosEvitaveis
        a.nascidos += r.nascidos
        porCidadeMap.set(r.cidade, a)
      }
      porCidade = [...porCidadeMap.entries()]
        .map(([cidadeNome, a]) => ({
          cidade: cidadeNome,
          obitosTotais: a.obitosTotais,
          obitosEvitaveis: a.obitosEvitaveis,
          taxaTotais: taxa(a.obitosTotais, a.nascidos, 1) ?? 0,
          taxaEvitaveis: taxa(a.obitosEvitaveis, a.nascidos, 1) ?? 0,
        }))
        .filter(r => r.obitosTotais > 3)
        .sort((a, b) => b.obitosTotais - a.obitosTotais)
        .slice(0, 20) // top 20 (card tem scroll)
    }

    const anoRecente = porAno.at(-1)

    return NextResponse.json({
      grupo,
      cidade: cidade ?? null,
      anoRecente: anoRecente?.ano ?? null,
      taxaTotais: anoRecente?.taxaTotais ?? 0,
      taxaEvitaveis: anoRecente?.taxaEvitaveis ?? 0,
      porAno,
      porCidade,
      cacheGeneratedAt: cache.generatedAt,
    })
  } catch (err) {
    console.error('ce-mortalidade-infantil-metrics:', req.url, err)
    const isMissing = err instanceof Error && (err as NodeJS.ErrnoException).code === 'ENOENT'
    return NextResponse.json(
      { error: isMissing
        ? 'Cache de mortalidade infantil (CE) não gerado ainda. Rode: node --env-file=.env.local scripts/build-ce-mortalidade-infantil-cache.js'
        : 'Erro ao buscar dados' },
      { status: 500 },
    )
  }
}
