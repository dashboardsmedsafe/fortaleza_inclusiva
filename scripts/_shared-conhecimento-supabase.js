/**
 * Grava (idempotente) um documento + seus chunks na base da Central de
 * Conhecimento (`kb_documentos`/`kb_chunks`, Supabase/pgvector) — usado por
 * todos os `ingest-conhecimento-*.js`. Extraído porque cada script repetia
 * o mesmo upsert (apaga chunks se o documento já existe, senão cria) +
 * geração de embedding — mesmo raciocínio de `_shared-conhecimento-carta-servico.js`.
 *
 *   const { gravarConhecimento } = require('./_shared-conhecimento-supabase')
 *   await gravarConhecimento({ fonte, titulo, url, area, secoes }) // secoes: [{ titulo, texto }]
 *
 * `area` (opcional) — classificação por área de política pública, EIXO
 * DIFERENTE de `fonte` (tipo de fonte: legislação/protocolo/evidência/
 * editais): 'saude' | 'educacao' | 'assistencia-social' | 'multissetorial'
 * (documento que trata saúde+educação+assistência juntas de propósito, não
 * dá pra rotular numa área só — ver docs/assistente-conhecimento.md
 * "Classificação por área"). Scripts existentes que não passam `area`
 * continuam funcionando normalmente (fica `null`, sem quebrar nada).
 */
const { createClient } = require('@supabase/supabase-js')
const OpenAI = require('openai')

const EMBEDDING_MODEL = 'text-embedding-3-small'

async function gravarConhecimento({ fonte, titulo, url, area, secoes }) {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const { data: existente } = await supabase.from('kb_documentos').select('id').eq('fonte', fonte).eq('titulo', titulo).maybeSingle()
  let documentoId = existente?.id
  if (documentoId) {
    await supabase.from('kb_chunks').delete().eq('documento_id', documentoId)
    if (area) await supabase.from('kb_documentos').update({ area }).eq('id', documentoId)
  } else {
    const { data, error } = await supabase.from('kb_documentos')
      .insert({ fonte, titulo, url_oficial: url, area: area ?? null })
      .select('id').single()
    if (error) throw error
    documentoId = data.id
  }

  console.log('Gerando embeddings...')
  const embeddings = await openai.embeddings.create({
    model: EMBEDDING_MODEL,
    input: secoes.map(s => s.texto),
  })

  const chunks = secoes.map((s, i) => ({
    documento_id: documentoId,
    ordem: i,
    rotulo: s.titulo,
    conteudo: s.texto,
    embedding: embeddings.data[i].embedding,
  }))

  const { error } = await supabase.from('kb_chunks').insert(chunks)
  if (error) throw error

  console.log(`${chunks.length} chunks gravados em kb_chunks (documento_id=${documentoId}).`)
}

module.exports = { gravarConhecimento }
