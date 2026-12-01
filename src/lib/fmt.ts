/** Formatadores de texto dos relatórios/apresentações (HTML, PPTX, ao vivo) — um lugar só pra não divergirem.
 *  null/undefined/NaN viram '—'. Módulo puro (sem fs). */
export const fmt = (n: number | null | undefined) =>
  n === null || n === undefined || Number.isNaN(n) ? '—' : Math.round(n).toLocaleString('pt-BR')
export const pct = (n: number | null | undefined) =>
  n === null || n === undefined || Number.isNaN(n) ? '—' : n.toFixed(1).replace('.', ',') + '%'
/** Escapa texto pra HTML — inclui `"` pra servir também dentro de atributo. */
export const esc = (s: string | null | undefined) =>
  (s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
