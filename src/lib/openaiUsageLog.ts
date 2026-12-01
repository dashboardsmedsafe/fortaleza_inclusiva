/**
 * Log de 1 linha por chamada à OpenAI — tokens de prompt/completion reais
 * (`response.usage`), pra trocar estimativa por número de produção sem
 * precisar instrumentar nada além de chamar isto depois de cada chamada.
 * Só console.log (mesmo destino dos outros logs do projeto) — sem
 * dependência nova, sem banco.
 */
import type OpenAI from 'openai'

export function logOpenAIUsage(label: string, resp: OpenAI.Chat.Completions.ChatCompletion): void {
  const u = resp.usage
  if (!u) return
  console.log(`[openai-usage] ${label} model=${resp.model} prompt=${u.prompt_tokens} completion=${u.completion_tokens} total=${u.total_tokens}`)
}
