/** Aviso de erro não bloqueante (toast no canto) — no lugar do window.alert, que trava a aba. Usável em hooks e handlers. */
export function notifyErro(msg: string) {
  if (typeof document === 'undefined') return
  const el = document.createElement('div')
  el.setAttribute('role', 'alert')
  el.textContent = msg
  el.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:200;max-width:360px;padding:10px 14px;border-radius:6px;background:#991B1B;color:#fff;font:600 13px/1.4 sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.25)'
  document.body.appendChild(el)
  setTimeout(() => el.remove(), 6000)
}
