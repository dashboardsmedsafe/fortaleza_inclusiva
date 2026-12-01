import { admin } from '@/lib/supabaseAdmin'
/**
 * Cache diário do texto gerado por IA nos relatórios (apontamentos/carta/
 * narrativa) — dado real desses relatórios muda no máximo 1x/dia (mesmo
 * padrão dos caches de métricas do projeto), então reprocessar a MESMA
 * combinação de relatório+recorte no mesmo dia é chamada de OpenAI
 * desperdiçada. PDF e PPTX do mesmo relatório passam pela mesma função de
 * agregação (`aggregateReport`/`aggregateEducacaoReport`), então cacheando
 * ali os dois formatos já saem batendo na mesma entrada.
 *
 * Tabela `ai_report_cache` no Supabase (migrations/2026-09-09_add-ai-report-cache.sql)
 * — não em arquivo local: no Vercel cada function roda em instância efêmera
 * sem filesystem compartilhado, então um cache em arquivo quase sempre dá
 * miss em produção. Supabase também reaproveita o cache entre usuários
 * diferentes, não só dentro da mesma instância. Acesso via service role
 * (server-side only, mesmo client de src/lib/page-access.ts) — sem RLS,
 * tabela nunca é tocada pelo client.
 *
 * Best-effort: falha de leitura/escrita do cache nunca derruba o relatório,
 * só volta a chamar a IA (mesmo espírito do fallback determinístico que já
 * existe em cada gerador).
 */
function today(): string {
  return new Date().toISOString().slice(0, 10) // YYYY-MM-DD
}

export async function withDailyCache<T>(key: string, compute: () => Promise<T>): Promise<T> {
  try {
    const { data } = await admin.from('ai_report_cache').select('date, value').eq('key', key).maybeSingle()
    if (data && data.date === today()) return data.value as T
  } catch (err) {
    console.error('[aiReportCache] falha ao ler cache:', err)
  }

  const value = await compute()
  try {
    await admin.from('ai_report_cache').upsert({ key, date: today(), value })
  } catch (err) {
    console.error('[aiReportCache] falha ao gravar cache:', err)
  }
  return value
}
