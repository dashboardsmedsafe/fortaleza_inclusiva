import { deflateSync, inflateSync } from 'zlib'
import jpeg from 'jpeg-js'
import { PDFDocument, PDFName, PDFNumber, PDFRawStream, PDFArray, PDFDict, PDFRef, type PDFObject } from 'pdf-lib'

/**
 * Emagrece o PDF que o Chromium gera: sombra/degradê/blur/opacity são rasterizados a 300 dpi FIXOS (nenhuma escala
 * do puppeteer muda isso — testado) e viram imagens de vários MB. Aqui cada imagem larga (≥ MIN_LARGURA px) é
 * reduzida pela metade (média 2×2, ≈150 dpi), sem mexer em layout, cor nem posição — o PDF continua com o mesmo desenho.
 * Imagem de fundo grande e pesada que ainda é menor que isso (ex.: capa com ilustração/degradê, ~105 dpi) vira JPEG
 * qualidade 85 (a transparência, se houver, fica em objeto próprio e é só reduzida). Só mexe em imagem Flate 8 bits sem predictor (DeviceRGB/DeviceGray/ICCBased de 1 ou 3 canais); qualquer outra fica como está.
 * Qualquer erro devolve o PDF original.
 */
const MIN_LARGURA = 1000
const MIN_PIXELS_PESADA = 400_000 // ~ imagem de página inteira
const MIN_BYTES_PESADA = 250_000
const JPEG_QUALIDADE = 85

const num = (o: PDFObject | undefined) => (o instanceof PDFNumber ? o.asNumber() : undefined)

/** Nº de canais da imagem (1 = cinza, 3 = RGB) ou 0 se não suportado. */
function canais(doc: PDFDocument, dict: PDFDict): number {
  let cs: PDFObject | undefined = dict.get(PDFName.of('ColorSpace'))
  if (cs instanceof PDFRef) cs = doc.context.lookup(cs)
  if (cs === PDFName.of('DeviceRGB')) return 3
  if (cs === PDFName.of('DeviceGray')) return 1
  if (cs instanceof PDFArray && cs.get(0) === PDFName.of('ICCBased')) {
    const icc = doc.context.lookup(cs.get(1))
    const n = icc instanceof PDFRawStream ? num(icc.dict.get(PDFName.of('N'))) : undefined
    return n === 3 || n === 1 ? n : 0
  }
  return 0
}

function metade(src: Uint8Array, w: number, h: number, c: number): { dados: Buffer; w: number; h: number } {
  const nw = w >> 1, nh = h >> 1
  const out = Buffer.allocUnsafe(nw * nh * c)
  for (let y = 0; y < nh; y++) {
    for (let x = 0; x < nw; x++) {
      const a = ((2 * y) * w + 2 * x) * c, b = a + w * c
      for (let k = 0; k < c; k++) out[(y * nw + x) * c + k] = (src[a + k] + src[a + c + k] + src[b + k] + src[b + c + k] + 2) >> 2
    }
  }
  return { dados: out, w: nw, h: nh }
}

export async function slimPdf(pdf: Uint8Array): Promise<Uint8Array> {
  try {
    const doc = await PDFDocument.load(pdf, { updateMetadata: false })
    let mudou = false
    for (const [ref, obj] of doc.context.enumerateIndirectObjects()) {
      if (!(obj instanceof PDFRawStream)) continue
      const d = obj.dict
      if (d.get(PDFName.of('Subtype')) !== PDFName.of('Image')) continue
      const w = num(d.get(PDFName.of('Width'))), h = num(d.get(PDFName.of('Height')))
      if (!w || !h || num(d.get(PDFName.of('BitsPerComponent'))) !== 8) continue
      const pesada = w * h >= MIN_PIXELS_PESADA && obj.contents.length >= MIN_BYTES_PESADA
      if (w < MIN_LARGURA && !pesada) continue
      const filtro = d.get(PDFName.of('Filter'))
      if (filtro !== PDFName.of('FlateDecode') || d.get(PDFName.of('DecodeParms')) || d.get(PDFName.of('Mask'))) continue
      const c = canais(doc, d)
      if (!c) continue
      const bruto = inflateSync(obj.contents)
      if (bruto.length !== w * h * c) continue // tamanho inesperado: não arrisca
      const novo = d.clone()
      let comprimido: Uint8Array
      if (w < MIN_LARGURA && c === 3) {
        // RGB pesado de resolução já moderada: JPEG (a transparência é outro objeto, tratado à parte)
        const rgba = Buffer.allocUnsafe(w * h * 4)
        for (let i = 0, j = 0; i < bruto.length; i += 3, j += 4) { rgba[j] = bruto[i]; rgba[j + 1] = bruto[i + 1]; rgba[j + 2] = bruto[i + 2]; rgba[j + 3] = 255 }
        comprimido = jpeg.encode({ data: rgba, width: w, height: h }, JPEG_QUALIDADE).data
        novo.set(PDFName.of('Filter'), PDFName.of('DCTDecode'))
      } else {
        const r = metade(bruto, w, h, c)
        novo.set(PDFName.of('Width'), PDFNumber.of(r.w))
        novo.set(PDFName.of('Height'), PDFNumber.of(r.h))
        comprimido = deflateSync(r.dados, { level: 9 })
      }
      novo.set(PDFName.of('Length'), PDFNumber.of(comprimido.length))
      if (comprimido.length >= obj.contents.length) continue
      doc.context.assign(ref, PDFRawStream.of(novo, comprimido))
      mudou = true
    }
    if (!mudou) return pdf
    const saida = await doc.save({ useObjectStreams: true })
    return saida.length < pdf.length ? saida : pdf
  } catch (e) {
    console.warn('[pdfSlim] falhou, devolvendo o PDF original:', e instanceof Error ? e.message : e)
    return pdf
  }
}
