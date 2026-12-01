import { supabase } from './supabase'

export interface PostMetadata {
  cardTitle?: string
  cardHtml?: string
  cardW?: number
  cardH?: number
  page?: string      // label da aba principal (ex: "Painel - PPI")
  tab?: string       // sub-aba (ex: "Nutrição")
  subtab?: string    // sub-sub-aba (ex: "Peso")
  [k: string]: unknown
}

export interface ComunidadePost {
  id: string
  conteudo: string
  contexto: string | null
  criadoPor: string | null
  criadoPorNome: string | null
  criadoEm: string
  status: 'aberto' | 'resolvido'
  fixado: boolean
  fixadoAte: string | null
  reacoes: Record<string, number>
  editadoEm: string | null
  metadata: PostMetadata | null
}

const T = 'comunidade_posts'

export async function loadPosts(limit = 100): Promise<ComunidadePost[]> {
  // Ordenação final (fixado ativo primeiro) é feita no client — "fixado"
  // sozinho não basta aqui porque o prazo pode já ter vencido (ver
  // isPinned() em ComunidadeView.tsx) e essa linha não é recalculada por
  // nenhum job em background.
  const { data, error } = await supabase
    .from(T)
    .select('id, conteudo, contexto, criado_por, criado_por_nome, criado_em, status, fixado, fixado_ate, reacoes, editado_em, metadata')
    .order('criado_em', { ascending: false })
    .limit(limit)
  if (error) throw error
  return (data ?? []).map(r => ({
    id: r.id as string,
    conteudo: r.conteudo as string,
    contexto: r.contexto as string | null,
    criadoPor: r.criado_por as string | null,
    criadoPorNome: r.criado_por_nome as string | null,
    criadoEm: r.criado_em as string,
    status: r.status as 'aberto' | 'resolvido',
    fixado: r.fixado as boolean,
    fixadoAte: r.fixado_ate as string | null,
    reacoes: (r.reacoes ?? {}) as Record<string, number>,
    editadoEm: r.editado_em as string | null,
    metadata: (r.metadata ?? null) as PostMetadata | null,
  }))
}

/** Contagem pro badge de "não lido" na sidebar — sem trazer o conteúdo dos posts. */
export async function countUnread(sinceISO: string): Promise<number> {
  const { count, error } = await supabase
    .from(T)
    .select('id', { count: 'exact', head: true })
    .neq('contexto', 'duvida')
    .gt('criado_em', sinceISO)
  if (error) throw error
  return count ?? 0
}

export async function savePost(conteudo: string, contexto: string | null, criadoPor: string | null, criadoPorNome?: string | null, metadata?: PostMetadata): Promise<void> {
  const { error } = await supabase.from(T).insert({ conteudo, contexto, criado_por: criadoPor, criado_por_nome: criadoPorNome ?? null, metadata: metadata ?? null })
  if (error) throw error
}

export async function updatePost(id: string, conteudo: string): Promise<void> {
  const { error } = await supabase.from(T).update({ conteudo, editado_em: new Date().toISOString() }).eq('id', id)
  if (error) throw error
}

export async function resolvePost(id: string, status: 'aberto' | 'resolvido'): Promise<void> {
  const { error } = await supabase.from(T).update({ status, editado_em: new Date().toISOString() }).eq('id', id)
  if (error) throw error
}

const FIXADO_DIAS = 7 // ponytail: prazo fixo, adicionar seletor de duração se algum dia precisar de outro valor

export async function pinPost(id: string, fixar: boolean): Promise<void> {
  const fixadoAte = fixar ? new Date(Date.now() + FIXADO_DIAS * 86_400_000).toISOString() : null
  const { error } = await supabase.from(T).update({ fixado: fixar, fixado_ate: fixadoAte }).eq('id', id)
  if (error) throw error
}

export async function updateReacoes(id: string, reacoes: Record<string, number>): Promise<void> {
  const { error } = await supabase.from(T).update({ reacoes }).eq('id', id)
  if (error) throw error
}

export async function deletePost(id: string): Promise<void> {
  const { error } = await supabase.from(T).delete().eq('id', id)
  if (error) throw error
}

export interface Comentario {
  id: string
  postId: string
  conteudo: string
  criadoPor: string | null
  criadoPorNome: string | null
  criadoEm: string
}

const TC = 'comunidade_comentarios'

export async function loadComentarios(postId: string): Promise<Comentario[]> {
  const { data, error } = await supabase
    .from(TC)
    .select('id, post_id, conteudo, criado_por, criado_por_nome, criado_em')
    .eq('post_id', postId)
    .order('criado_em', { ascending: true })
  if (error) throw error
  return (data ?? []).map(r => ({
    id: r.id as string,
    postId: r.post_id as string,
    conteudo: r.conteudo as string,
    criadoPor: r.criado_por as string | null,
    criadoPorNome: r.criado_por_nome as string | null,
    criadoEm: r.criado_em as string,
  }))
}

export async function addComentario(postId: string, conteudo: string, criadoPor: string | null, criadoPorNome?: string | null): Promise<void> {
  const { error } = await supabase.from(TC).insert({ post_id: postId, conteudo, criado_por: criadoPor, criado_por_nome: criadoPorNome ?? null })
  if (error) throw error
}

export async function updateComentario(id: string, conteudo: string): Promise<void> {
  const { error } = await supabase.from(TC).update({ conteudo }).eq('id', id)
  if (error) throw error
}

export async function deleteComentario(id: string): Promise<void> {
  const { error } = await supabase.from(TC).delete().eq('id', id)
  if (error) throw error
}

/** Contagem de comentários por post pro feed (sem abrir a thread) — 1 query só, traz apenas post_id. */
export async function loadComentarioCounts(postIds: string[]): Promise<Record<string, number>> {
  if (postIds.length === 0) return {}
  const { data, error } = await supabase.from(TC).select('post_id').in('post_id', postIds)
  if (error) throw error
  const counts: Record<string, number> = {}
  for (const r of data ?? []) counts[r.post_id as string] = (counts[r.post_id as string] ?? 0) + 1
  return counts
}
