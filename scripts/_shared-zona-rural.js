/**
 * CORE_RULE:zona_rural@1 em SQL cru, pros build-*-cache.js (CommonJS, não importam .ts). Espelha `bairroRural`,
 * `zonaMatriculaJoin` e `zonaRuralCrianca` de src/lib/core-rules.ts — mudou lá, mude aqui (npm run check:core-rules).
 * Camada 1 (crianças): zona declarada na matrícula escolar (por CPF, a mais recente); camada 2: nome do bairro contém 'ZONA RURAL'.
 */
const BAIRRO_RURAL = (b) => `${b}.nome LIKE '%ZONA RURAL%' /* CORE_RULE:zona_rural@1 camada=nome */`
const ZONA_MATRICULA_JOIN = (u) => `LEFT JOIN (
      SELECT REPLACE(REPLACE(cpf, '.', ''), '-', '') AS cpf, SUBSTRING_INDEX(GROUP_CONCAT(zona_residencia ORDER BY id DESC), ',', 1) AS zona_decl
      FROM esc_processo_matricula
      WHERE (excluido = 0 OR excluido IS NULL) AND zona_residencia IN ('Rural', 'Urbana') AND cpf IS NOT NULL AND cpf <> ''
      GROUP BY 1
    ) zm ON zm.cpf = ${u}.cpf`
const ZONA_MATRICULA_RESP_JOIN = (u) => `LEFT JOIN (
      SELECT REPLACE(REPLACE(responsavel_cpf, '.', ''), '-', '') AS cpf, SUBSTRING_INDEX(GROUP_CONCAT(zona_residencia ORDER BY id DESC), ',', 1) AS zona_decl
      FROM esc_processo_matricula
      WHERE (excluido = 0 OR excluido IS NULL) AND zona_residencia IN ('Rural', 'Urbana') AND responsavel_cpf IS NOT NULL AND responsavel_cpf <> ''
      GROUP BY 1
    ) zg ON zg.cpf = ${u}.cpf`
const ZONA_RURAL_GESTANTE = (b) => `IF(zg.zona_decl IS NOT NULL, zg.zona_decl = 'Rural', ${BAIRRO_RURAL(b)})`
const ZONA_RURAL_CRIANCA = (b) => `IF(zm.zona_decl IS NOT NULL, zm.zona_decl = 'Rural', ${BAIRRO_RURAL(b)})`
module.exports = { BAIRRO_RURAL, ZONA_MATRICULA_JOIN, ZONA_RURAL_CRIANCA, ZONA_MATRICULA_RESP_JOIN, ZONA_RURAL_GESTANTE }
