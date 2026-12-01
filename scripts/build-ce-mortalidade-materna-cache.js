/**
 * Cache Mortalidade Materna — CEARÁ (só Fortaleza) -> data/ce-mortalidade-materna-cache.json.
 * Fonte: CSVs SVS (extracao_mortalidade_materna_svas_CE.py + nascidos vivos CE).
 * Uso: node scripts/build-ce-mortalidade-materna-cache.js
 */
const fs = require('fs')
const path = require('path')
const { parseCSV } = require('./lib/csv')

const DIR = path.join(__dirname, 'svas')
const OUT_PATH = path.join(__dirname, '..', 'data', 'ce-mortalidade-materna-cache.json')
const MUNICIPIO = 'Fortaleza'

function lerCSV(pasta) {
  const f = fs.readdirSync(path.join(DIR, pasta)).filter(n => /^CE_.*\.csv$/.test(n)).sort().pop()
  return parseCSV(fs.readFileSync(path.join(DIR, pasta, f), 'utf-8')).filter(r => r['localidade (nome)'] === MUNICIPIO)
}

const nascidos = {}
for (const r of lerCSV('consolidado_natalidade_CE_CE')) nascidos[r.ano] = (nascidos[r.ano] ?? 0) + Number(r.valor)

const mat = lerCSV('consolidado_mortalidade_materna_CE')
const obitos = {}
for (const r of mat) if (r['indicador (nome)'] === 'Maternos declarados') obitos[r.ano] = (obitos[r.ano] ?? 0) + Number(r.valor)
const rows = Object.keys(obitos).map(ano => ({ ano: Number(ano), cidade: MUNICIPIO, obitos: obitos[ano], nascidos: nascidos[ano] ?? 0 }))
if (!rows.length) throw new Error('Nenhuma linha de Fortaleza — rode a extração SVS do CE antes')
const anoMaxGlobal = Math.max(...mat.map(r => Number(r.ano)))
fs.writeFileSync(OUT_PATH, JSON.stringify({ generatedAt: new Date().toISOString(), anoMaxGlobal, rows }))
console.log(`Gravado ${OUT_PATH} (${rows.length} linhas)`)
