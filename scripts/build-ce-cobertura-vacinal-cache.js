/**
 * Cache Cobertura Vacinal — CEARÁ (só Fortaleza) -> data/ce-cobertura-vacinal-cache.json.
 * Fonte: CSV consolidado do painel infoms (scripts/svas/extracao_svas_vacinacao_cobertura.py,
 * rodado com UF_ALVO = CE). Ano 2026 excluído (incompleto/preliminar, regra de negócio).
 * Uso: node scripts/build-ce-cobertura-vacinal-cache.js
 */
const fs = require('fs')
const path = require('path')
const { parseCSV } = require('./lib/csv')

const CSV = path.join(__dirname, 'svas', 'consolidado_vacinacao_cobertura_CE', 'cobertura_vacinal_consolidado.csv')
const OUT_PATH = path.join(__dirname, '..', 'data', 'ce-cobertura-vacinal-cache.json')

const rows = parseCSV(fs.readFileSync(CSV, 'utf-8'))
  .filter(r => /Fortaleza/.test(r.cidade) && Number(r.ano) !== 2026)
  .map(r => ({ vacina: r.vacina, ano: Number(r.ano), municipio: 'Fortaleza', coberturaPct: Math.round(Number(r.cobertura) * 10000) / 100 }))
if (!rows.length) throw new Error('Nenhuma linha de Fortaleza')
fs.writeFileSync(OUT_PATH, JSON.stringify({ generatedAt: new Date().toISOString(), rows }))
console.log(`Gravado ${OUT_PATH} (${rows.length} linhas)`)
