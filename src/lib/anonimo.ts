/**
 * Modo Anônimo (demonstração): trava o painel num município modelo e esconde tudo que o identifica.
 * - Município modelo: São Raimundo Nonato (id 220) — escolhido em 2026-11-18 por ter volume bom em saúde, educação e assistência
 *   (2.319 crianças, 1.832 matriculadas, 19 gestantes ativas, 318 famílias com roteiro).
 * - Nome da cidade: um MutationObserver troca o texto no DOM (cobre todas as telas de uma vez, sem mexer em cada View).
 *   As Views continuam recebendo o nome real por prop/URL — só o que aparece na tela é trocado.
 * - Mapa: `PiauiMap` vira o Piauí neutro (sem cidade destacada/zoom/calor); CSS `.ppi-mapa` tira clique/hover.
 * - Unidades/escolas/bairros: `mascararJson` (chamado pelo authFetch) troca por "Unidade 123" estável (mesmo nome → mesmo código)
 *   os valores de string cujo NOME DE CHAVE casa com RE_CHAVE, e o `nome` dentro de arrays `unidades`.
 * - Relatórios/apresentações (HTML/slides em JSON): `mascararTexto` troca cidade, território (Serra da Capivara) e GRE (13ª) em qualquer
 *   string, e os nomes de unidade já vistos nas outras respostas (por isso: abrir as abas antes de gerar o relatório).
 * LIMITES: heurística por nome de chave (chave nova com outro nome vaza — conferir ao criar cache novo); nomes dentro de texto
 *   livre, atributos (title/tooltip) e PDFs/PPT gerados não são mascarados.
 */
export const ANON_CIDADE = { id: 220, nome: 'Município Modelo' } as const

const RE_NOME = /s[ãa]o\s+raimundo\s+nonato/gi
const RE_TERRITORIO = /serra\s+da\s+capivara/gi // território do município modelo
const RE_GRE = /\b13\s*[ªaºo°]?\s*GRE\b/gi // GRE do município modelo

/** Troca cidade, território e GRE do município modelo por nomes genéricos. */
export function trocarIdentidade(t: string): string {
  return t.replace(RE_NOME, ANON_CIDADE.nome).replace(RE_TERRITORIO, 'Território Modelo').replace(RE_GRE, 'GRE')
}
let obs: MutationObserver | null = null

function mascarar(no: Node) {
  if (no.nodeType === Node.TEXT_NODE) {
    const t = no.nodeValue
    if (t) { const novo = trocarIdentidade(t); if (novo !== t) no.nodeValue = novo }
    return
  }
  const w = document.createTreeWalker(no, NodeFilter.SHOW_TEXT)
  for (let n = w.nextNode(); n; n = w.nextNode()) mascarar(n)
}

let desejado = false // o usuário ligou o modo (sobrevive à troca de painel; `ligado` só vale enquanto um painel que sabe mascarar está aberto)
export const anonimoDesejado = () => desejado
/** Painel que sabe mascarar (PPI Geral, PPI Interativo) chama ao montar; ao desmontar, `pausarAnonimo`. */
export const retomarAnonimo = () => { if (desejado) aplicar(true) }
export const pausarAnonimo = () => aplicar(false)

/** Nome de outro município (ranking do PPI Interativo) → "Município A", "B"… pela posição. */
export const municipioAnonimo = (i: number) => `Município ${String.fromCharCode(65 + (i % 26))}`

export function setAnonimo(on: boolean) { desejado = on; aplicar(on) }

function aplicar(on: boolean) {
  if (typeof document === 'undefined') return
  const html = document.documentElement
  ligado = on
  if (on) {
    html.dataset.anonimo = '1'
    mascarar(document.body)
    obs ??= new MutationObserver(ms => ms.forEach(m => {
      m.addedNodes.forEach(mascarar)
      if (m.type === 'characterData') mascarar(m.target)
    }))
    obs.observe(document.body, { childList: true, subtree: true, characterData: true })
  } else {
    delete html.dataset.anonimo
    obs?.disconnect()
  }
}

let ligado = false
export const isAnonimo = () => ligado

const RE_CHAVE = /unidade|escola|bairro|creche|ubs|cras/i
const RE_NAO_NOME = /id$|cidade|qtd|total|count|tipo|zona/i // unidadeId, unidadeCidadeId, totalUnidades...

const vistos = new Set<string>() // nomes de unidade já trocados em respostas anteriores — pra achá-los também dentro de HTML/texto de relatório
let reVistos: RegExp | null = null
const escapar = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Relatório/apresentação vêm como HTML/texto longo numa chave só: troca identidade + nomes de unidade vistos nas outras respostas. */
function mascararTexto(t: string): string {
  t = trocarIdentidade(t)
  if (t.length < 80 || !vistos.size) return t
  reVistos ??= new RegExp([...vistos].sort((a, b) => b.length - a.length).map(escapar).join('|'), 'gi')
  return t.replace(reVistos, m => pseudonimo(m))
}

function pseudonimo(nome: string): string {
  if (nome.trim().length >= 5 && !vistos.has(nome.trim())) { vistos.add(nome.trim()); reVistos = null }
  let h = 0
  for (const c of nome.trim().toLowerCase()) h = (h * 31 + c.charCodeAt(0)) % 900
  return `Unidade ${100 + h}`
}

/** Percorre o JSON da resposta trocando nomes de unidade/escola/bairro. Devolve novo valor (não muta). */
export function mascararJson(v: unknown, chave = ''): unknown {
  if (typeof v === 'string') {
    if (v && RE_CHAVE.test(chave) && !RE_NAO_NOME.test(chave) && v !== 'SEM UNIDADE') return pseudonimo(v)
    return mascararTexto(v)
  }
  if (Array.isArray(v)) return v.map(x => mascararJson(x, chave))
  if (v && typeof v === 'object') {
    const noUnidades = /^unidades$/i.test(chave)
    return Object.fromEntries(Object.entries(v).map(([k, x]) =>
      [k, noUnidades && k === 'nome' && typeof x === 'string' ? pseudonimo(x) : mascararJson(x, k)]))
  }
  return v
}
