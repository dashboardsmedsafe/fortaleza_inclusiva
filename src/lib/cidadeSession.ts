import crypto from 'crypto'

/**
 * Sessão do "Painel Cidades - Educação" (login público por cidade, ver
 * src/app/publico-educacao). Sem conta Supabase por cidade — só um cookie
 * assinado (HMAC) guardando o id da cidade, pra não depender de sessão
 * server-side. src/lib/locationFilter.ts lê esse cookie e força o filtro de
 * cidade em toda query, ignorando qualquer `?cidade=` que o cliente mande —
 * é isso que impede ver dados de outra cidade, não a UI.
 */

export const CIDADE_SESSION_COOKIE = 'pce_cidade'

// ponytail: sem secret dedicado, cai na service role key (já é só do servidor,
// nunca chega no cliente). Setar CIDADE_SESSION_SECRET na Vercel se quiser rotacionar
// esse cookie sem invalidar as chamadas Supabase.
const SECRET = process.env.CIDADE_SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || ''

const MAX_AGE_MS = 1000 * 60 * 60 * 24 * 30 // 30 dias

function sign(cidadeId: number, exp: number): string {
  return crypto.createHmac('sha256', SECRET).update(`${cidadeId}.${exp}`).digest('hex')
}

export function issueCidadeToken(cidadeId: number): { token: string; maxAgeSeconds: number } {
  const exp = Date.now() + MAX_AGE_MS
  return { token: `${cidadeId}.${exp}.${sign(cidadeId, exp)}`, maxAgeSeconds: MAX_AGE_MS / 1000 }
}

export function verifyCidadeToken(token: string | undefined | null): number | null {
  if (!token) return null
  const [idStr, expStr, sig] = token.split('.')
  const cidadeId = Number(idStr)
  const exp = Number(expStr)
  if (!Number.isInteger(cidadeId) || cidadeId <= 0 || !Number.isFinite(exp) || !sig) return null
  if (Date.now() > exp) return null

  const expected = sign(cidadeId, exp)
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null
  return cidadeId
}

/** Lê e valida o cookie de sessão direto do header `cookie` — usado tanto por
 *  src/lib/locationFilter.ts (trava o filtro) quanto por src/lib/page-access.ts
 *  (trava o acesso à rota) pra não duplicar o parse do cookie nos dois. */
export function cidadeFromCookie(req: Request): number | null {
  const raw = req.headers.get('cookie') ?? ''
  const m = raw.match(new RegExp(`(?:^|;\\s*)${CIDADE_SESSION_COOKIE}=([^;]+)`))
  return m ? verifyCidadeToken(decodeURIComponent(m[1])) : null
}

export function hashSenha(senha: string): string {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(senha, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

export function verifySenha(senha: string, stored: string): boolean {
  const [salt, hash] = stored.split(':')
  if (!salt || !hash) return false
  const check = crypto.scryptSync(senha, salt, 64).toString('hex')
  const a = Buffer.from(hash, 'hex')
  const b = Buffer.from(check, 'hex')
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}
