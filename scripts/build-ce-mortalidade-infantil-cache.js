/**
 * Cache Mortalidade Infantil — CEARÁ (só Fortaleza) -> data/ce-mortalidade-infantil-cache.json.
 * Fonte: CSVs SVS (extracao_mortalidade_infantil_svas_CE.py + nascidos vivos CE).
 * Uso: node scripts/build-ce-mortalidade-infantil-cache.js
 */
const fs = require('fs')
const path = require('path')
const { parseCSV } = require('./lib/csv')

const DIR = path.join(__dirname, 'svas')
const OUT_PATH = path.join(__dirname, '..', 'data', 'ce-mortalidade-infantil-cache.json')
const MUNICIPIO = 'Fortaleza'

function lerCSV(pasta) {
  const f = fs.readdirSync(path.join(DIR, pasta)).filter(n => /^CE_.*\.csv$/.test(n)).sort().pop()
  return parseCSV(fs.readFileSync(path.join(DIR, pasta, f), 'utf-8')).filter(r => r['localidade (nome)'] === MUNICIPIO)
}

const nascidos = {}
for (const r of lerCSV('consolidado_natalidade_CE_CE')) nascidos[r.ano] = (nascidos[r.ano] ?? 0) + Number(r.valor)

const porChave = new Map()
for (const r of lerCSV('consolidado_mortalidade_infantil_CE')) {
  const grupo = r['grupoetario (nome)']
  const k = `${grupo}|${r.ano}`
  const acc = porChave.get(k) ?? { grupo, ano: Number(r.ano), cidade: MUNICIPIO, obitosTotais: 0, obitosEvitaveis: 0, nascidos: nascidos[r.ano] ?? 0 }
  if (r['indicador (nome)'] === 'Óbitos totais') acc.obitosTotais += Number(r.valor)
  else if (r['indicador (nome)'] === 'Causas evitáveis') acc.obitosEvitaveis += Number(r.valor)
  porChave.set(k, acc)
}
const rows = [...porChave.values()]
if (!rows.length) throw new Error('Nenhuma linha de Fortaleza — rode a extração SVS do CE antes')
fs.writeFileSync(OUT_PATH, JSON.stringify({ generatedAt: new Date().toISOString(), rows }))
console.log(`Gravado ${OUT_PATH} (${rows.length} linhas)`)
