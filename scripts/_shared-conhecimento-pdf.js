/**
 * Extração de texto de PDF pra ingestão da Central de Conhecimento —
 * extraído de ingest-conhecimento-plano-nacional-pnpi.js (usado ali sozinho
 * até então) porque virou padrão repetido com os cadernos FMUSP/MDAS
 * (2026-09-18): baixa (URL) ou lê (arquivo local) um PDF, roda `pdftotext`
 * e separa em páginas, e monta chunks a partir de uma lista de seções com
 * página inicial (tirada do ÍNDICE/SUMÁRIO do próprio PDF, verificada
 * contra o texto extraído — nunca adivinhada), dividindo em partes quando
 * uma seção estoura o limite de tokens da embedding.
 *
 * IMPORTANTE pra PDF de 2 colunas: `pdftotext -layout` (usado nos scripts
 * `ingest-conhecimento-*.js` de HTML) INTERLEAVA colunas erradas nesse tipo
 * de leiaute — aqui usa o modo padrão do `pdftotext` (SEM `-layout`, só
 * `-enc UTF-8`), que reconstrói a ordem de leitura certa (achado real no
 * PNPI, ver ingest-conhecimento-plano-nacional-pnpi.js). `pdftotext`
 * precisa estar instalado (poppler-utils).
 */
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const TAMANHO_MAX_CHUNK_PADRAO = 20000 // ~5000 tokens, folga sob o limite de 8191 da embedding

function limparPaginaPdf(texto) {
  return texto
    .split('\n')
    .filter(linha => !/^\s*\d{1,4}\s*$/.test(linha)) // linha só com número de página
    .join('\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** origem: URL http(s) ou caminho de arquivo local. */
async function extrairPaginasPdf(origem) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kb-pdf-'))
  const pdfPath = path.join(tmpDir, 'doc.pdf')
  const txtPath = path.join(tmpDir, 'doc.txt')
  try {
    if (/^https?:\/\//i.test(origem)) {
      console.log(`Baixando ${origem} ...`)
      const res = await fetch(origem)
      if (!res.ok) throw new Error(`Falha ao baixar PDF: HTTP ${res.status}`)
      fs.writeFileSync(pdfPath, Buffer.from(await res.arrayBuffer()))
    } else {
      console.log(`Lendo ${origem} ...`)
      fs.copyFileSync(origem, pdfPath)
    }
    console.log('Extraindo texto (pdftotext, ordem de leitura padrão)...')
    execFileSync('pdftotext', ['-enc', 'UTF-8', pdfPath, txtPath])
    const texto = fs.readFileSync(txtPath, 'utf8')
    return texto.split('\f')
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  }
}

/**
 * secoesToc: [[titulo, paginaInicial], ..., ['__fim__', paginaFinalExclusiva]]
 * — página inicial de cada seção (0-indexed, igual ao array de `paginas`),
 * a última entrada só marca onde a última seção termina.
 */
function montarChunksPdf(paginas, secoesToc, tamanhoMax = TAMANHO_MAX_CHUNK_PADRAO) {
  const secoes = []
  for (let i = 0; i < secoesToc.length - 1; i++) {
    const [titulo, inicio] = secoesToc[i]
    const fim = secoesToc[i + 1][1]
    const texto = limparPaginaPdf(paginas.slice(inicio, fim).join('\n'))
    if (texto.length <= tamanhoMax) {
      secoes.push({ titulo, texto })
      continue
    }
    const numPartes = Math.ceil(texto.length / tamanhoMax)
    const paginasSecao = paginas.slice(inicio, fim)
    const paginasPorParte = Math.ceil(paginasSecao.length / numPartes)
    for (let p = 0; p < numPartes; p++) {
      const bloco = paginasSecao.slice(p * paginasPorParte, (p + 1) * paginasPorParte)
      if (bloco.length === 0) continue
      secoes.push({ titulo: `${titulo} (parte ${p + 1} de ${numPartes})`, texto: limparPaginaPdf(bloco.join('\n')) })
    }
  }
  return secoes
}

module.exports = { extrairPaginasPdf, montarChunksPdf, limparPaginaPdf, TAMANHO_MAX_CHUNK_PADRAO }
