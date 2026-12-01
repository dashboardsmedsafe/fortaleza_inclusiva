import { NextResponse } from 'next/server'
import { admin } from '@/lib/supabaseAdmin'
// Era união fixa de 4 valores — agora string livre pra suportar papéis
// personalizados (ver src/lib/page-access.ts). Os 4 papéis de sistema abaixo
// continuam válidos e são os únicos com comportamento hardcoded fora da
// tabela `role_pages` (ver migrations/2026-09-02_add-roles-role-pages.sql).
export type Role = string

/** Papel de quem tem conta no Auth mas nenhuma linha em user_roles: não casa com nenhuma linha de role_pages/role_tools,
 *  então não enxerga página nem rota nenhuma (fail-closed). O admin atribui um papel em Admin → Usuários. */
export const ROLE_SEM_ACESSO = 'sem-acesso'

const IS_DEV = process.env.NODE_ENV !== 'production' && !process.env.VERCEL // bypass de auth só em dev local, nunca na Vercel

/* Sessão já validada por token, por 60 s na instância: cada chamada de API fazia 2 idas ao Supabase (getUser + user_roles), e o relatório
   geral faz ~15 chamadas internas com o mesmo token (Active CPU na Vercel, 2026-11-18). Mudança de papel/usuário via Admin limpa na hora
   (invalidateSessaoCache); revogação feita direto no Supabase vale em até 60 s. Só guarda sessão válida — token inválido sempre reconsulta. */
const SESSAO_TTL_MS = 60_000
const sessoes = new Map<string, { at: number; v: { id: string; role: Role } }>()
export function invalidateSessaoCache() { sessoes.clear() }

export async function resolveUserAndRole(token: string): Promise<{ id: string; role: Role } | null> {
  const s = sessoes.get(token)
  if (s && Date.now() - s.at < SESSAO_TTL_MS) return s.v
  const v = await consultarSessao(token)
  if (v) {
    if (sessoes.size >= 500) sessoes.clear()
    sessoes.set(token, { at: Date.now(), v })
  }
  return v
}

async function consultarSessao(token: string): Promise<{ id: string; role: Role } | null> {
  const { data, error } = await admin.auth.getUser(token)
  if (error || !data.user) return null

  const { data: roleRow } = await admin
    .from('user_roles')
    .select('role')
    .eq('user_id', data.user.id)
    .maybeSingle()

  return { id: data.user.id, role: (roleRow?.role as Role | undefined) ?? ROLE_SEM_ACESSO }
}

export async function resolveRole(token: string): Promise<Role | null> {
  return (await resolveUserAndRole(token))?.role ?? null
}

/**
 * Exige uma sessão válida cujo papel esteja em `allowed`. Em dev local
 * (NODE_ENV !== 'production') o guarda é ignorado — bypass de auth do
 * ambiente já usado no client (ver DEV_USER em app-client.tsx).
 */
export async function requireRole(
  req: Request,
  allowed: Role[],
): Promise<{ role: Role } | NextResponse> {
  if (IS_DEV) return { role: 'admin' }

  const token = req.headers.get('authorization')?.replace('Bearer ', '')
  if (!token) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })

  const role = await resolveRole(token)
  if (!role) return NextResponse.json({ error: 'Sessão inválida' }, { status: 401 })

  if (!allowed.includes(role)) {
    return NextResponse.json({ error: 'Acesso restrito' }, { status: 403 })
  }

  return { role }
}
