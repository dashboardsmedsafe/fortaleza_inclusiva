/** Imprime o iframe do relatório com o título dele (ex.: "Relatório de Educação — Altos") como nome sugerido do PDF.
 *  O navegador usa o título da página de cima ao imprimir um iframe, senão o arquivo sai como o nome do painel. */
export function printIframe(win: Window | null | undefined, titulo?: string) {
  if (!win) return
  const antes = document.title
  const novo = titulo ?? win.document.title
  if (novo) document.title = novo
  const restaurar = () => { document.title = antes }
  window.addEventListener('afterprint', restaurar, { once: true })
  win.focus()
  win.print()
  // Chrome bloqueia em print(); em navegador que não bloqueia, o afterprint acima restaura.
  restaurar()
}
