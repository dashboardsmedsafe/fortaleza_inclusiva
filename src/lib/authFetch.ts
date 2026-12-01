// Cache em memória das respostas GET: os dados vêm de data/*-cache.json (só mudam no deploy),
// então guardar por 6 h evita refazer a requisição ao trocar de aba e voltar. `{ cache: 'no-store' }` força busca fresca.
const CACHE_TTL_MS = 6 * 60 * 60 * 1000
const cache = new Map<string, { expires: number; response: Response }>()

export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const cacheable = (init.method ?? 'GET').toUpperCase() === 'GET'
  if (cacheable && init.cache !== 'no-store') {
    const hit = cache.get(input)
    if (hit && hit.expires > Date.now()) return hit.response.clone()
  }
  const res = await fetch(input, init)
  if (cacheable && res.ok) {
    const meiaNoite = new Date().setHours(24, 0, 0, 0)
    cache.set(input, { expires: Math.min(Date.now() + CACHE_TTL_MS, meiaNoite), response: res.clone() })
  }
  return res
}
