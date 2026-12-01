import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'
import { requirePageAccess } from '@/lib/page-access'

/**
 * Fonte: data/ce-nascidos-vivos-cache.json, pré-agregado por
 * scripts/build-ce-nascidos-vivos-cache.js. Atualize com:
 *   node --env-file=.env.local scripts/build-ce-nascidos-vivos-cache.js
 */

const CACHE_PATH = path.join(process.cwd(), 'data', 'ce-nascidos-vivos-cache.json')

interface Row { ano: number; cidade: string; total: number }
interface Cache { generatedAt: string; rows: Row[] }

let cached: Cache | null = null
function loadCache(): Cache {
  if (cached) return cached
  cached = JSON.parse(fs.readFileSync(CACHE_PATH, 'utf-8')) as Cache
  return cached
}

export async function GET(req: Request) {
  const guard = await requirePageAccess(req, 'dashboard-apresentacao')
  if (guard instanceof NextResponse) return guard

  const { searchParams } = new URL(req.url)
  const cidade = searchParams.get('cidade') ?? undefined

  try {
    const cache = loadCache()
    const rows = cache.rows.filter(r => !cidade || r.cidade === cidade)

    const porAnoMap = new Map<number, number>()
    for (const r of rows) porAnoMap.set(r.ano, (porAnoMap.get(r.ano) ?? 0) + r.total)
    const porAno = [...porAnoMap.entries()]
      .sort(([a], [b]) => a - b)
      .map(([ano, total]) => ({ ano, total }))

    let porCidade: { cidade: string; total: number }[] = []
    if (!cidade) {
      const anoMax = Math.max(...cache.rows.map(r => r.ano), -Infinity)
      const porCidadeMap = new Map<string, number>()
      for (const r of cache.rows) {
        if (r.ano !== anoMax) continue
        if (r.cidade.toLowerCase().includes('indefinido')) continue
        porCidadeMap.set(r.cidade, (porCidadeMap.get(r.cidade) ?? 0) + r.total)
      }
      porCidade = [...porCidadeMap.entries()]
        .map(([cidadeNome, total]) => ({ cidade: cidadeNome, total }))
        .filter(r => r.total > 0)
        .sort((a, b) => b.total - a.total)
        .slice(0, 10)
    }

    const anoRecente = porAno.at(-1)
    const anoAnterior = porAno.at(-2)
    const totalRecente = anoRecente?.total ?? 0
    const totalAnterior = anoAnterior?.total ?? 0
    const variacao = totalAnterior > 0
      ? Math.round(((totalRecente - totalAnterior) / totalAnterior) * 1000) / 10
      : 0

    return NextResponse.json({
      cidade: cidade ?? null,
      anoRecente: anoRecente?.ano ?? null,
      totalRecente,
      variacao,
      porAno,
      porCidade,
      cacheGeneratedAt: cache.generatedAt,
    })
  } catch (err) {
    console.error('ce-nascidos-vivos-metrics:', req.url, err)
    const isMissing = err instanceof Error && (err as NodeJS.ErrnoException).code === 'ENOENT'
    return NextResponse.json(
      { error: isMissing
        ? 'Cache de nascidos vivos (CE) não gerado ainda. Rode: node --env-file=.env.local scripts/build-ce-nascidos-vivos-cache.js'
        : 'Erro ao buscar dados' },
      { status: 500 },
    )
  }
}
