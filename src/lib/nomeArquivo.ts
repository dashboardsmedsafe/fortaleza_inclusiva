/** Nome do arquivo baixado a partir do título do relatório, que já traz tipo + local do filtro
 *  ("Relatório PPAIC — Altos", "Relatório de Educação — Território X", "… — Piauí (Estado)").
 *  Vira "Relatório PPAIC - Altos"; estado vira só "Piauí"; caracteres proibidos no Windows saem. Sem título → `fallback`. */
export function nomeArquivoRelatorio(titulo: string | null | undefined, fallback: string): string {
  const t = (titulo ?? '').replace(/\s+/g, ' ').trim() || fallback
  return t.replace(/\s*—\s*/g, ' - ').replace(/\s*\(Estado\)/i, '').replace(/[\\/:*?"<>|]/g, '-')
}
