/**
 * Cache Nascidos Vivos — CEARÁ (só Fortaleza) -> data/ce-nascidos-vivos-cache.json.
 * Fonte: CSV do painel SVS (scripts/svas/extracao_nascidos_vivos_svas_CE.py).
 * Uso: node scripts/build-ce-nascidos-vivos-cache.js
 */
const fs = require('fs')
const path = require('path')
const { parseCSV } = require('./lib/csv')

const DIR = path.join(__dirname, 'svas')
const OUT_PATH = path.join(__dirname, '..', 'data', 'ce-nascidos-vivos-cache.json')
const MUNICIPIO = 'Fortaleza'

function lerCSV(pasta) {
  const f = fs.readdirSync(path.join(DIR, pasta)).filter(n => /^CE_.*\.csv$/.test(n)).sort().pop()
  return parseCSV(fs.readFileSync(path.join(DIR, pasta, f), 'utf-8')).filter(r => r['localidade (nome)'] === MUNICIPIO)
}

const porChave = new Map()
for (const r of lerCSV('consolidado_natalidade_CE_CE')) {
  const k = r.ano
  const acc = porChave.get(k) ?? { ano: Number(r.ano), cidade: MUNICIPIO, total: 0 }
  acc.total += Number(r.valor)
  porChave.set(k, acc)
}
const rows = [...porChave.values()]
if (!rows.length) throw new Error('Nenhuma linha de Fortaleza — rode a extração SVS do CE antes')
fs.writeFileSync(OUT_PATH, JSON.stringify({ generatedAt: new Date().toISOString(), rows }))
console.log(`Gravado ${OUT_PATH} (${rows.length} linhas)`)
