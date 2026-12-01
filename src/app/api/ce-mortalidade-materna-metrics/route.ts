import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'
import { requirePageAccess } from '@/lib/page-access'

/**
 * Fonte: data/ce-mortalidade-materna-cache.json, pré-agregado por
 * scripts/build-ce-mortalidade-materna-cache.js. Atualize com:
 *   node --env-file=.env.local scripts/build-ce-mortalidade-materna-cache.js
 */

const CACHE_PATH = path.join(process.cwd(), 'data', 'ce-mortalidade-materna-cache.json')

interface Row { ano: number; cidade: string; obitos: number; nascidos: number }
interface Cache { generatedAt: string; anoMaxGlobal: number; rows: Row[] }

let cached: Cache | null = null
function loadCache(): Cache {
  if (cached) return cached
  cached = JSON.parse(fs.readFileSync(CACHE_PATH, 'utf-8')) as Cache
  return cached
}

const taxa = (obitos: number, nascidos: number) =>
  nascidos > 0 ? Math.round((obitos / nascidos) * 100_000 * 10) / 10 : null

export async function GET(req: Request) {
  const guard = await requirePageAccess(req, 'dashboard-apresentacao')
  if (guard instanceof NextResponse) return guard

  const { searchParams } = new URL(req.url)
  const cidade = searchParams.get('cidade') ?? undefined

  try {
    const cache = loadCache()
    const rows = cache.rows.filter(r => !cidade || r.cidade === cidade)

    const porAnoMap = new Map<number, { obitos: number; nascidos: number }>()
    for (const r of rows) {
      const a = porAnoMap.get(r.ano) ?? { obitos: 0, nascidos: 0 }
      a.obitos += r.obitos
      a.nascidos += r.nascidos
      porAnoMap.set(r.ano, a)
    }
    const porAno = [...porAnoMap.entries()]
      .sort(([a], [b]) => a - b)
      .map(([ano, a]) => ({ ano, obitos: a.obitos, taxa: taxa(a.obitos, a.nascidos) ?? 0 }))

    let porCidade: { cidade: string; obitos: number; taxa: number }[] = []
    if (!cidade) {
      const porCidadeMap = new Map<string, { obitos: number; nascidos: number }>()
      for (const r of cache.rows) {
        if (r.ano !== cache.anoMaxGlobal) continue
        if (r.cidade.toLowerCase().includes('indefinido')) continue
        const a = porCidadeMap.get(r.cidade) ?? { obitos: 0, nascidos: 0 }
        a.obitos += r.obitos
        a.nascidos += r.nascidos
        porCidadeMap.set(r.cidade, a)
      }
      porCidade = [...porCidadeMap.entries()]
        .map(([cidadeNome, a]) => ({ cidade: cidadeNome, obitos: a.obitos, taxa: taxa(a.obitos, a.nascidos) ?? 0 }))
        .filter(r => r.obitos > 0)
        .sort((a, b) => b.obitos - a.obitos || b.taxa - a.taxa)
        .slice(0, 10)
    }

    const anoRecente = porAno.at(-1)

    return NextResponse.json({
      cidade: cidade ?? null,
      anoRecente: anoRecente?.ano ?? null,
      obitos: anoRecente?.obitos ?? 0,
      taxa: anoRecente?.taxa ?? 0,
      porAno,
      porCidade,
      cacheGeneratedAt: cache.generatedAt,
    })
  } catch (err) {
    console.error('ce-mortalidade-materna-metrics:', req.url, err)
    const isMissing = err instanceof Error && (err as NodeJS.ErrnoException).code === 'ENOENT'
    return NextResponse.json(
      { error: isMissing
        ? 'Cache de mortalidade materna (CE) não gerado ainda. Rode: node --env-file=.env.local scripts/build-ce-mortalidade-materna-cache.js'
        : 'Erro ao buscar dados' },
      { status: 500 },
    )
  }
}
