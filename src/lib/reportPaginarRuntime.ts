/**
 * Paginação em tempo de renderização dos relatórios A4 montados à mão (reportTemplate.ts: Saúde/PPI geral, mensal, mortalidade).
 * Mesma regra do relatório PPAIC (paginateSection em reportPpaicTemplate.ts), mas medindo o layout de verdade no navegador:
 *  - o corpo de cada folha (.section-body) tem altura útil até o rodapé; o que passa do limite sai da folha;
 *  - bloco "atômico" (cartão, rosca, alerta, nota) vai inteiro para a folha seguinte;
 *  - lista de barras (.bar-chart) e tabela (.table-wrap) são divididas por linhas: o resto continua num card novo na folha
 *    seguinte (a tabela repete o cabeçalho);
 *  - título de subseção (.subsection-title) nunca fica sozinho no fim da folha: vai junto com o bloco que ele abre;
 *  - a folha nova repete barra superior e rodapé, não o banner da seção (.sec nem [data-so-1a]); a numeração "NN / TT" dos rodapés é refeita;
 *  - bloco maior que a folha inteira fica onde está (cortado no rodapé, como antes) — nunca trava nem cria folha vazia.
 * Roda dentro do iframe do preview e o PDF sai do HTML já paginado (outerHTML do iframe); o /api/export-pdf mantém JS desligado.
 * A função é serializada com toString(): tem que ser autossuficiente (sem referências a nada fora dela).
 */
function paginar() {
  const w = window as unknown as { __ppiPaginado?: boolean }
  if (w.__ppiPaginado) return
  w.__ppiPaginado = true

  const TOL = 0.5
  const limite = (body: HTMLElement) => body.getBoundingClientRect().bottom - parseFloat(getComputedStyle(body).paddingBottom || '0')
  const ehTitulo = (el: Element) => el.classList.contains('subsection-title')

  /** Linhas (barras ou <tr>) que ainda cabem; devolve o card novo com as que sobram, ou null se nenhuma cabe / não é lista. */
  function dividirLista(k: HTMLElement, lim: number): HTMLElement | null {
    let linhas: HTMLElement[] = []
    let tbody: HTMLElement | null = null
    if (k.classList.contains('bar-chart')) linhas = Array.from(k.children).filter(c => c.classList.contains('bar-row')) as HTMLElement[]
    else if (k.classList.contains('table-wrap')) {
      tbody = k.querySelector('tbody')
      linhas = tbody ? (Array.from(tbody.children) as HTMLElement[]) : []
    } else return null
    if (linhas.length < 2) return null
    // borda/padding do contêiner depois da última linha também precisa caber (ex.: moldura da tabela)
    // (o <tfoot>, se houver, vai para a última folha da tabela: não conta na folha que está sendo fechada)
    const tf = tbody ? (k.querySelector('tfoot') as HTMLElement | null) : null
    const extra = Math.max(0, k.getBoundingClientRect().bottom - (tf ? tf.getBoundingClientRect().height : 0) - linhas[linhas.length - 1].getBoundingClientRect().bottom)
    const cabem = linhas.filter(l => l.getBoundingClientRect().bottom + extra <= lim + TOL).length
    if (cabem < 1 || cabem >= linhas.length) return null
    const resto = linhas.slice(cabem)
    const novo = k.cloneNode(false) as HTMLElement
    novo.setAttribute('data-continua', '1')
    if (tbody) {
      const tabela = k.querySelector('table') as HTMLElement
      const t = tabela.cloneNode(false) as HTMLElement
      const colgroup = tabela.querySelector('colgroup') // larguras de coluna (table-layout:fixed)
      if (colgroup) t.appendChild(colgroup.cloneNode(true))
      const thead = tabela.querySelector('thead')
      if (thead) t.appendChild(thead.cloneNode(true))
      const tb = tbody.cloneNode(false) as HTMLElement
      resto.forEach(l => tb.appendChild(l))
      t.appendChild(tb)
      if (tf) t.appendChild(tf) // linha de total acompanha o fim da tabela
      novo.appendChild(t)
    } else resto.forEach(l => novo.appendChild(l))
    return novo
  }

  /** Se o corpo da folha transborda, move o excedente para uma folha nova (inserida depois) e a devolve; senão null. */
  function dividir(page: HTMLElement): HTMLElement | null {
    const body = page.querySelector(':scope > .section-body') as HTMLElement | null
    if (!body) return null
    const lim = limite(body)
    const filhos = Array.from(body.children) as HTMLElement[]
    const i = filhos.findIndex(f => f.getBoundingClientRect().bottom > lim + TOL)
    if (i < 0) return null
    let mover: HTMLElement[]
    const resto = dividirLista(filhos[i], lim)
    if (resto) mover = [resto].concat(filhos.slice(i + 1))
    else {
      let ini = i
      while (ini > 0 && ehTitulo(filhos[ini - 1])) ini--
      // nada antes do bloco que estoura: ele sozinho já é maior que a folha → fica; só seguem os que vêm depois
      mover = ini === 0 ? filhos.slice(i + 1) : filhos.slice(ini)
    }
    if (!mover.length) return null
    const nova = page.cloneNode(false) as HTMLElement
    Array.from(page.children).forEach(ch => {
      if (ch === body) {
        const nb = body.cloneNode(false) as HTMLElement
        mover.forEach(m => nb.appendChild(m))
        nova.appendChild(nb)
      } else if (!ch.classList.contains('sec') && !ch.hasAttribute('data-so-1a')) nova.appendChild(ch.cloneNode(true))
    })
    page.parentNode!.insertBefore(nova, page.nextSibling)
    return nova
  }

  function numerar() {
    const pages = Array.from(document.querySelectorAll('.page')) as HTMLElement[]
    const total = pages.length, DOTS = 6, n = (v: number) => String(v).padStart(2, '0')
    pages.forEach((p, idx) => {
      const label = p.querySelector('.plabel'), dots = p.querySelectorAll('.progress-dots span')
      if (!label) return
      const pagina = idx + 1
      label.textContent = `${n(pagina)} / ${n(total)}`
      const ativo = total > 1 ? Math.round(((pagina - 1) / (total - 1)) * (DOTS - 1)) : 0
      dots.forEach((d, k) => d.classList.toggle('active', k === ativo))
    })
  }

  const rodar = () => {
    let mexeu = false
    Array.from(document.querySelectorAll('.page')).forEach(origem => {
      let atual: HTMLElement | null = origem as HTMLElement
      for (let guarda = 0; atual && guarda < 12; guarda++) {
        atual = dividir(atual)
        if (atual) mexeu = true
      }
    })
    if (mexeu) numerar()
  }
  // Fonte web e imagens mudam as alturas DEPOIS da 1ª medição (texto mais largo = mais linhas): repete a verificação enquanto o
  // layout assenta. `rodar` só age em folha que ainda transborda, então repetir é seguro.
  const iniciar = () => {
    const f = document.fonts
    ;(f && f.ready ? f.ready : Promise.resolve()).then(rodar)
    if (f && f.addEventListener) f.addEventListener('loadingdone', rodar)
    ;[300, 900, 2000].forEach(ms => setTimeout(rodar, ms))
  }
  if (document.readyState === 'complete') iniciar()
  else window.addEventListener('load', iniciar)
}

/** Script pronto para ir dentro de <script> no HTML do relatório. */
export const PAGINAR_JS = `(${paginar.toString()})()`
