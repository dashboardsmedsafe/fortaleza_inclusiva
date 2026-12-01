/**
 * Parser compartilhado pra "Carta de Serviços" gov.br (template usado em
 * `gov.br/pt-br/servicos/...`) — usado pelos scripts de ingestão da Central
 * de Conhecimento que ingerem esse tipo de página (ver
 * ingest-conhecimento-crianca-feliz.js e ingest-conhecimento-cras.js).
 * Extraído porque é o mesmo parser regex frágil (depende da estrutura HTML
 * exata do template) em mais de 1 fonte — evita 2 versões que podem
 * divergir se o gov.br mudar o template (mesmo raciocínio de
 * `_shared-cache-constants.js`, mas pra HTML em vez de SQL).
 *
 * Achado válido pra qualquer fonte gov.br: a requisição precisa de
 * cabeçalho de navegador completo (Accept/Accept-Language, não só
 * User-Agent) — sem isso o gov.br responde 403.
 *
 * Achado nº 2 (gov.br/mec especificamente, ver ingest-conhecimento-pnipi.js):
 * alguns subdomínios gov.br têm bot-detection por fingerprint de TLS (tipo
 * Akamai/F5), que bloqueia o `fetch()` do Node (undici) com uma página de
 * desafio JS mesmo com os headers certos, mas deixa `curl` passar — por
 * isso `buscarHtmlGovBr` chama `curl` via subprocesso em vez de usar
 * `fetch()` direto. Mais lento e depende de `curl` estar instalado, mas é o
 * que funciona de forma confiável nesses subdomínios.
 */
const { execFileSync } = require('node:child_process')
const ENTIDADES = {
  '&nbsp;': ' ', '&amp;': '&',
  '&aacute;': 'á', '&Aacute;': 'Á', '&eacute;': 'é', '&Eacute;': 'É',
  '&iacute;': 'í', '&Iacute;': 'Í', '&oacute;': 'ó', '&Oacute;': 'Ó',
  '&uacute;': 'ú', '&Uacute;': 'Ú', '&atilde;': 'ã', '&Atilde;': 'Ã',
  '&otilde;': 'õ', '&Otilde;': 'Õ', '&acirc;': 'â', '&Acirc;': 'Â',
  '&ecirc;': 'ê', '&Ecirc;': 'Ê', '&ccedil;': 'ç', '&Ccedil;': 'Ç',
  '&ordm;': 'º', '&ordf;': 'ª',
}

function limparTexto(html) {
  let text = html
    // comentários TAL/Plone (template não-renderizado) aparecem soltos no
    // HTML servido por essa página — cortar antes de stripar as tags.
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
  for (const [ent, ch] of Object.entries(ENTIDADES)) text = text.split(ent).join(ch)
  return text
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim()
}

const HEADERS_NAVEGADOR = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'pt-BR,pt;q=0.9',
}

function extrairSecoesCartaServico(html) {
  const inicio = html.indexOf('<ul class="servico">')
  const fim = html.indexOf('<div class="tile', inicio)
  if (inicio === -1 || fim === -1) throw new Error('Carta de serviço não encontrada — página oficial mudou de estrutura, revisar parser antes de gravar.')
  const secao = html.slice(inicio, fim)

  // 1 chunk por seção ("<a ... class="titulo toggle-link...">Título</a>"
  // marca o início de cada uma) — split-por-lookahead.
  const partes = secao
    .split(/(?=<a href="#"[^>]*class="titulo toggle-link)/g)
    .slice(1)

  return partes.map(p => {
    const m = p.match(/^<a[^>]*>([^<]+)<\/a>/)
    if (!m) throw new Error(`Seção sem título reconhecível: ${p.slice(0, 80)}`)
    const titulo = limparTexto(m[1])
    return { titulo, texto: limparTexto(p) }
  })
}

async function baixarCartaServico(url) {
  const res = await fetch(url, { headers: HEADERS_NAVEGADOR })
  if (!res.ok) throw new Error(`Falha ao baixar carta de serviço: HTTP ${res.status}`)
  return extrairSecoesCartaServico(await res.text())
}

/** Ver "Achado nº 2" no comentário do topo do arquivo. */
function baixarHtmlGovBr(url) {
  return execFileSync('curl', [
    '-sL', '-A', HEADERS_NAVEGADOR['User-Agent'],
    '-H', `Accept: ${HEADERS_NAVEGADOR.Accept}`,
    '-H', `Accept-Language: ${HEADERS_NAVEGADOR['Accept-Language']}`,
    url,
  ], { maxBuffer: 20 * 1024 * 1024, encoding: 'utf8' })
}

module.exports = { limparTexto, HEADERS_NAVEGADOR, extrairSecoesCartaServico, baixarCartaServico, baixarHtmlGovBr }
