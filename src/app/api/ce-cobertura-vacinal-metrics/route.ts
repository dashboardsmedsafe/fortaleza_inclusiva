import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'
import { requirePageAccess } from '@/lib/page-access'

/**
 * Fonte: data/ce-cobertura-vacinal-cache.json, pré-agregado por
 * scripts/build-ce-cobertura-vacinal-cache.js (já exclui o ano 2026,
 * incompleto/preliminar). Atualize com:
 *   node --env-file=.env.local scripts/build-ce-cobertura-vacinal-cache.js
 */

const CACHE_PATH = path.join(process.cwd(), 'data', 'ce-cobertura-vacinal-cache.json')

interface Row { vacina: string; ano: number; municipio: string; coberturaPct: number }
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
  const vacinaParam = searchParams.get('vacina') ?? 'BCG'
  const cidade = searchParams.get('cidade') ?? undefined
  /* painel do Ceará é só Fortaleza (SVS): o cache traz apenas a linha 'Fortaleza', não existe linha 'TODAS' */
  const municipio = 'Fortaleza'

  try {
    const cache = loadCache()

    const anoMax = Math.max(...cache.rows.map(r => r.ano), -Infinity)

    const map: Record<string, number> = {}
    for (const r of cache.rows) {
      if (r.ano === anoMax && r.municipio === municipio) map[r.vacina] = r.coberturaPct
    }

    const trend = cache.rows
      .filter(r => r.vacina === vacinaParam && r.municipio === municipio)
      .sort((a, b) => a.ano - b.ano)
      .map(r => ({ ano: r.ano, cobertura: r.coberturaPct }))

    return NextResponse.json({
      cidade: cidade ?? null,
      anoRecente: anoMax,
      vacinas: map,
      trend,
      cacheGeneratedAt: cache.generatedAt,
    })
  } catch (err) {
    console.error('ce-cobertura-vacinal-metrics:', req.url, err)
    const isMissing = err instanceof Error && (err as NodeJS.ErrnoException).code === 'ENOENT'
    return NextResponse.json(
      { error: isMissing
        ? 'Cache de cobertura vacinal (CE) não gerado ainda. Rode: node --env-file=.env.local scripts/build-ce-cobertura-vacinal-cache.js'
        : 'Erro ao buscar dados' },
      { status: 500 },
    )
  }
}
