import { NextResponse } from 'next/server'
import { admin } from '@/lib/supabaseAdmin'
import { resolveUserAndRole, type Role } from '@/lib/auth-guard'
import { getRolePages, getRoleDefaultPage } from '@/lib/page-access'
import { getUserTools } from '@/lib/tool-access'

export type { Role }

export async function GET(req: Request) {
  const token = req.headers.get('authorization')?.replace('Bearer ', '')
  if (!token) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })

  const resolved = await resolveUserAndRole(token)
  if (!resolved) return NextResponse.json({ error: 'Sessão inválida' }, { status: 401 })
  const { id, role } = resolved

  // Nome exibido: fonte única é public.users (o painel edita ali; user_metadata só tem o do cadastro)
  const [pages, defaultPage, tools, { data: u }] = await Promise.all([getRolePages(role), getRoleDefaultPage(role), getUserTools(id, role), admin.from('users').select('name').eq('id', id).maybeSingle()])
  return NextResponse.json({ role, pages, defaultPage: defaultPage ?? null, tools, name: (u?.name as string | null) ?? null })
}
