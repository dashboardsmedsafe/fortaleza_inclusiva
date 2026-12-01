import { after } from 'next/server'
import crypto from 'crypto'
import { admin } from '@/lib/supabaseAdmin'
import { resolveUserAndRole } from './auth-guard'
import { publicPageForRequest } from './publicHosts'

/**
 * Registro de acesso a dado sensível e de ação administrativa (tabela `access_log`,
 * migrations/2026-10-07_add-access-log.sql). Grava DEPOIS de responder (`after`), então não
 * atrasa a rota, e nunca derruba a rota: qualquer erro aqui é só um console.error.
 *
 * Só chame em ponto que importa (lista nominal, exportação, ação admin, login) — não em
 * rota de métricas comum. Nunca passe dado pessoal em `detalhe`.
 */

const IS_DEV = process.env.NODE_ENV !== 'production' && !process.env.VERCEL // dev local não tem sessão real: não grava no Supabase de verdade
const SALT = process.env.ACCESS_LOG_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY || ''

function hashIp(req: Request): string | null {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  return ip ? crypto.createHash('sha256').update(`${SALT}|${ip}`).digest('hex').slice(0, 16) : null
}

const intOuNull = (v: string | null) => (v && Number.isInteger(Number(v)) && Number(v) > 0 ? Number(v) : null)

export function logAccess(req: Request, acao: string, detalhe?: Record<string, string | number | boolean | null>) {
  if (IS_DEV) return
  // Painel Aberto - PPAIC (ppaic-dados.vercel.app): sem login e de dados agregados, não entra no registro (decisão 2026-10-07).
  // O Painel Cidades - Educação (login por cidade) continua registrando.
  if (publicPageForRequest(req) === 'dashboard-ppaic') return
  try {
    after(async () => {
      try {
        const url = new URL(req.url)
        const token = req.headers.get('authorization')?.replace('Bearer ', '')
        const user = token ? await resolveUserAndRole(token) : null
        await admin.from('access_log').insert({
          user_id: user?.id ?? null,
          papel: user?.role ?? null,
          acao,
          rota: url.pathname,
          metodo: req.method,
          host: url.hostname,
          filtros: { territorio: intOuNull(url.searchParams.get('territorio')), cidade: intOuNull(url.searchParams.get('cidade')), gre: intOuNull(url.searchParams.get('gre')) },
          detalhe: detalhe ?? null,
          ip_hash: hashIp(req),
        })
      } catch (err) {
        console.error('[accessLog] falha ao gravar:', err)
      }
    })
  } catch (err) {
    console.error('[accessLog] falha ao agendar:', err)
  }
}
