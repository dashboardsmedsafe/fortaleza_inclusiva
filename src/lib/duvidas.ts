import { supabase } from './supabase'
import type { PostMetadata } from './comunidade'

/**
 * "Tirar dúvida": tabelas próprias (duvidas / duvida_respostas), separadas da Comunidade.
 * Leitura só do autor (e-mail do login) ou admin; resposta só admin — regras no banco (RLS),
 * ver migrations/2026-10-14_duvidas-tabelas-proprias.sql.
 */
export interface Duvida {
  id: string
  conteudo: string
  criadoPor: string
  criadoPorNome: string | null
  criadoEm: string
  status: 'aberto' | 'resolvido'
  resolvidoEm: string | null
  metadata: PostMetadata | null
}

export interface Resposta {
  id: string
  duvidaId: string
  conteudo: string
  criadoPor: string | null
  criadoPorNome: string | null
  criadoEm: string
}

const T = 'duvidas'
const TR = 'duvida_respostas'
const COLS = 'id, conteudo, criado_por, criado_por_nome, criado_em, status, resolvido_em, metadata'

function mapDuvida(r: Record<string, unknown>): Duvida {
  return {
    id: r.id as string,
    conteudo: r.conteudo as string,
    criadoPor: r.criado_por as string,
    criadoPorNome: r.criado_por_nome as string | null,
    criadoEm: r.criado_em as string,
    status: r.status as 'aberto' | 'resolvido',
    resolvidoEm: r.resolvido_em as string | null,
    metadata: (r.metadata ?? null) as PostMetadata | null,
  }
}

export async function saveDuvida(conteudo: string, email: string, nome: string | null, metadata?: PostMetadata): Promise<void> {
  const { error } = await supabase.from(T).insert({ conteudo, criado_por: email, criado_por_nome: nome, metadata: metadata ?? null })
  if (error) throw error
}

/** Todas as dúvidas (a policy só devolve tudo pra admin; pro resto, só as do próprio e-mail). */
export async function loadDuvidas(limit = 200): Promise<Duvida[]> {
  const { data, error } = await supabase.from(T).select(COLS).order('criado_em', { ascending: false }).limit(limit)
  if (error) throw error
  return (data ?? []).map(mapDuvida)
}

export async function resolveDuvida(id: string, status: 'aberto' | 'resolvido'): Promise<void> {
  const { error } = await supabase.from(T).update({ status, resolvido_em: status === 'resolvido' ? new Date().toISOString() : null }).eq('id', id)
  if (error) throw error
}

export async function deleteDuvida(id: string): Promise<void> {
  const { error } = await supabase.from(T).delete().eq('id', id)
  if (error) throw error
}

export async function addResposta(duvidaId: string, conteudo: string, email: string | null, nome: string | null): Promise<void> {
  const { error } = await supabase.from(TR).insert({ duvida_id: duvidaId, conteudo, criado_por: email, criado_por_nome: nome })
  if (error) throw error
}

/** Respostas de várias dúvidas de uma vez, agrupadas por dúvida. */
export async function loadRespostasPorDuvida(ids: string[]): Promise<Record<string, Resposta[]>> {
  if (ids.length === 0) return {}
  const { data, error } = await supabase
    .from(TR).select('id, duvida_id, conteudo, criado_por, criado_por_nome, criado_em')
    .in('duvida_id', ids).order('criado_em', { ascending: true })
  if (error) throw error
  const out: Record<string, Resposta[]> = {}
  for (const r of data ?? []) {
    ;(out[r.duvida_id as string] ??= []).push({
      id: r.id as string, duvidaId: r.duvida_id as string, conteudo: r.conteudo as string,
      criadoPor: r.criado_por as string | null, criadoPorNome: r.criado_por_nome as string | null, criadoEm: r.criado_em as string,
    })
  }
  return out
}

/** Dúvidas enviadas por `email` (admin também vê as dos outros — por isso o filtro explícito). */
export async function loadDuvidasDe(email: string): Promise<Duvida[]> {
  const { data, error } = await supabase.from(T).select(COLS).eq('criado_por', email).order('criado_em', { ascending: false }).limit(200)
  if (error) throw error
  return (data ?? []).map(mapDuvida)
}

/** Badge "resposta nova": respostas depois de `sinceISO` nas dúvidas de `email`. */
export async function countRespostasNovas(email: string, sinceISO: string): Promise<number> {
  const { data: minhas, error } = await supabase.from(T).select('id').eq('criado_por', email)
  if (error) throw error
  const ids = (minhas ?? []).map(r => r.id as string)
  if (ids.length === 0) return 0
  const { count, error: e2 } = await supabase.from(TR).select('id', { count: 'exact', head: true }).in('duvida_id', ids).gt('criado_em', sinceISO)
  if (e2) throw e2
  return count ?? 0
}
