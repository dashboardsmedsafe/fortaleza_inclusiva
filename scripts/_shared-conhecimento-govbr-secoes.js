/**
 * Parser compartilhado pras páginas de conteúdo gov.br que usam o template
 * de "tiles" com cabeçalho por seção (`<h1 class="outstanding-title">`,
 * `<h2 class="outstanding-title">` ou `<h2 style="font-size: 18px">` — os 3
 * jeitos observados de marcar cabeçalho de seção nesse template, ver
 * ingest-conhecimento-evidencia-primeira-infancia.js,
 * ingest-conhecimento-saude-materna.js e ingest-conhecimento-pnipi.js).
 * Detecta os cabeçalhos automaticamente em vez de listar título por título à
 * mão — mais robusto a mudança de conteúdo (só quebra se o template HTML
 * mudar, não se o texto de uma seção mudar).
 *
 * Tiles de puro link ("Saiba mais", "Saiba Mais", "Mais informações" — sem
 * conteúdo autocontido, só lista de link relacionado) ficam de fora por
 * padrão.
 */
const SECOES_LINK_APENAS = new Set(['saiba mais', 'mais informações', 'saiba mais.'])

const ENTIDADES_NUMERICAS = {
  '&#8211;': '–', '&#8212;': '—', '&#8220;': '"', '&#8221;': '"',
  '&#8216;': '‘', '&#8217;': '’', '&#8230;': '…',
}

function limparTexto(html) {
  let texto = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
  for (const [ent, ch] of Object.entries(ENTIDADES_NUMERICAS)) texto = texto.split(ent).join(ch)
  return texto
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim()
}

function extrairSecoesGovBr(html, { pularTitulos = [], tamanhoMinimo = 120 } = {}) {
  const main = html.match(/<main[\s\S]*?<\/main>/i)
  if (!main) throw new Error('Tag <main> não encontrada — página oficial mudou de estrutura, revisar antes de gravar.')
  const conteudo = main[0]

  const pular = new Set([...SECOES_LINK_APENAS, ...pularTitulos.map(t => t.toLowerCase())])
  const marcadores = [...conteudo.matchAll(/<h[12][^>]*(?:class="outstanding-title"|style="font-size: 18px")[^>]*>([^<]+)<\/h[12]>/g)]
  if (marcadores.length === 0) throw new Error('Nenhum cabeçalho de seção encontrado — página oficial mudou de estrutura, revisar antes de gravar.')

  const secoes = []
  for (let i = 0; i < marcadores.length; i++) {
    const titulo = limparTexto(marcadores[i][1])
    if (pular.has(titulo.toLowerCase())) continue
    const inicio = marcadores[i].index
    const fim = i + 1 < marcadores.length ? marcadores[i + 1].index : conteudo.length
    const texto = limparTexto(conteudo.slice(inicio, fim))
    // seção curta demais é cabeçalho repetido ou menu de links (ex.: "Contexto
    // / Como Funciona"), não conteúdo autocontido — descartar.
    if (texto.length < tamanhoMinimo) continue
    secoes.push({ titulo, texto })
  }
  return secoes
}

/**
 * Subpáginas gov.br "artigo simples" (sem template de tiles/cabeçalho — só
 * um bloco de texto corrido, com botões de compartilhamento repetidos no
 * topo e no rodapé e uma linha "Atualizado em DATA") — achado em
 * ingest-conhecimento-pnipi.js (`/pnipi/contexto`, `/pnipi/como-funciona`,
 * `/pnipi/metas-e-indicadores`) e reaproveitado em
 * ingest-conhecimento-crianca-alfabetizada.js (mesmo template do MEC).
 */
function extrairConteudoSimplesGovBr(html, contexto) {
  const main = html.match(/<main[\s\S]*?<\/main>/i)
  if (!main) throw new Error(`Tag <main> não encontrada${contexto ? ` em ${contexto}` : ''} — página oficial mudou de estrutura, revisar antes de gravar.`)
  let texto = limparTexto(main[0])
  texto = texto
    .replace(/Compartilhe:\s*Compartilhe por Facebook\s*Compartilhe por Twitter\s*Compartilhe por LinkedIn\s*Compartilhe por WhatsApp\s*link para Copiar para área de transferência/gi, ' ')
    .replace(/Atualizado em\s*\d{2}\/\d{2}\/\d{4}\s*\d{2}h\d{2}/gi, ' ')
    .replace(/^Info\s*/i, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
  return texto
}

module.exports = { extrairSecoesGovBr, extrairConteudoSimplesGovBr, limparTexto }
