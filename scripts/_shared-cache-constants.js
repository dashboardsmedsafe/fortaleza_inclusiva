/**
 * Fonte única dos IDs de cidade excluída pros scripts CommonJS de cache da
 * Assistência Social — eles não podem importar `.ts`, então antes cada um
 * copiava esta lista à mão (9 lugares: 8 scripts + a função `.ts` gêmea).
 * Espelha exatamente:
 *   CIDADE_TESTE_ID (src/lib/core-rules.ts) = 283
 *   ASSISTENCIA_CIDADES_TESTE_EXTRA (src/lib/core-metrics/assistencia/_shared.ts) = [1, 10, 11, 12]
 *   ASSISTENCIA_CIDADES_FORA_PROGRAMA (_shared.ts) = [] (Teresina 3 / Parnaíba 170 voltaram em 2026-11-10)
 * Se qualquer uma dessas mudar do lado `.ts`, atualizar aqui também — não tem
 * como importar `.ts` num script CommonJS. Ver CORE_RULE:assistencia_cidade_excluida@1.
 */
const ASSISTENCIA_CIDADES_EXCLUIDAS = [283, 1, 10, 11, 12]
const ASSISTENCIA_CIDADES_EXCLUIDAS_SQL = ASSISTENCIA_CIDADES_EXCLUIDAS.join(', ')

/**
 * CORE_RULE:visitadora_mesma_cidade@1 — espelho de visitadoraMesmaCidadeSQL()
 * em src/lib/core-metrics/assistencia/_shared.ts (script CommonJS não importa
 * .ts). Decisão de negócio 2026-09-14: visitadora só conta vinculada à família
 * se tiver unidade (CRAS) ATIVA na MESMA CIDADE da família. Se a versão .ts
 * mudar, atualizar aqui também.
 */
function visitadoraMesmaCidadeSQL(visitadoraIdExpr, familiaBairroIdExpr) {
  return `EXISTS (
    SELECT 1
    FROM usuario_has_unidade_saude uhus_mc
    JOIN unidade_saude us_mc ON us_mc.id = uhus_mc.unidade_saude_id AND (us_mc.excluido = 0 OR us_mc.excluido IS NULL)
    JOIN end_bairro b_mc ON b_mc.id = ${familiaBairroIdExpr}
    WHERE uhus_mc.usuario_id = ${visitadoraIdExpr}
      AND uhus_mc.perfil_na_unidade_id = 36
      AND uhus_mc.status = 1 AND (uhus_mc.excluido = 0 OR uhus_mc.excluido IS NULL)
      AND us_mc.end_cidade_id = b_mc.end_cidade_id
  )`
}

const PERFIL_EDUCADOR_SOCIAL = 36

/**
 * Ids de usuário com vínculo ATIVO de Educador(a) Social numa unidade —
 * mesma lógica de `getVisitadoraIds` em `core-metrics/assistencia/_shared.ts`
 * (script CommonJS não importa `.ts`, cópia igual às demais deste arquivo).
 */
async function getVisitadoraIds(conn) {
  const [rows] = await conn.execute(`
    SELECT DISTINCT uhus.usuario_id
    FROM usuario_has_unidade_saude uhus
    JOIN unidade_saude us ON us.id = uhus.unidade_saude_id AND (us.excluido = 0 OR us.excluido IS NULL) /* CORE_RULE:excluido_ativo@2 table=us */
    JOIN usuario u ON u.id = uhus.usuario_id
      AND (u.excluido = 0 OR u.excluido IS NULL)
    WHERE uhus.perfil_na_unidade_id = ${PERFIL_EDUCADOR_SOCIAL}
      AND uhus.status = 1
      AND (uhus.excluido = 0 OR uhus.excluido IS NULL)
  `)
  return rows.map(r => Number(r.usuario_id)).filter(Number.isFinite)
}

/**
 * Derived table: ids de família com visitadora ATIVA vinculada — CORE_RULE:
 * visitadora_da_familia@1 (fonte é `visitadora_has_familia`, NUNCA a coluna
 * solta `usu_familia.visitadora_id`), espelho de `familiaComVisitadoraSQL`
 * em `core-metrics/assistencia/_shared.ts`.
 */
function familiaComVisitadoraSQL(visIds) {
  const visIdsList = visIds.length ? visIds.join(', ') : '-1'
  return `
  SELECT DISTINCT vhf.usu_familia_id AS fid
  FROM visitadora_has_familia vhf
  JOIN usu_familia fam_v ON fam_v.id = vhf.usu_familia_id
  WHERE (vhf.excluido = 0 OR vhf.excluido IS NULL) AND vhf.situacao = 'ATIVO'
    AND vhf.visitadora_id IN (${visIdsList})
    AND ${visitadoraMesmaCidadeSQL('vhf.visitadora_id', 'fam_v.end_bairro_id')}`
}

/**
 * CORE_RULE (decisão 2026-10-15): "criança" da Assistência = idade < 7 nos municípios do Criança Feliz, idade < 4 nos demais.
 * Espelho de CRIANCA_FELIZ_IDS (src/lib/criancaFeliz.ts) e de idadeMaxCriancaSQL() (_shared.ts) — script CommonJS não importa .ts.
 */
const CRIANCA_FELIZ_IDS_SQL = '18, 22, 23, 24, 40, 55, 65, 105, 128, 165, 182, 192, 198, 203, 216, 229, 235, 236, 237'
const idadeMaxCriancaSQL = (cidadeIdExpr) => `IF(${cidadeIdExpr} IN (${CRIANCA_FELIZ_IDS_SQL}), 7, 4)`

/**
 * Criança BPC (decisão 2026-10-15) — espelho de criancasBpcBaseSQL()/criancasBpcPorFamiliaSQL()/criancasBpcUidsSQL() em
 * src/lib/core-metrics/assistencia/_shared.ts (script CommonJS não importa .ts): Plano de Visita da Criança (parecer 54), questão 841
 * "Tipo de Público", escolha 995 "Criança de 0 a 6 anos (BPC)". Conta se a criança JÁ FOI MARCADA BPC em ALGUM plano (não só a última
 * resposta); DECISÃO 2026-11-12: vale só o ÚLTIMO plano FINALIZADO da criança (plano 'Em andamento' nunca conta). Fora do Criança Feliz a criança BPC (0-6) conta como "criança" junto com a de 0-3.
 */
const PERFIL_CRIANCA_IDS_SQL = '5, 9' // CORE_RULE:crianca_definicao@1 (PERFIL_CRIANCA_IDS em src/lib/core-rules.ts)
function criancasBpcBaseSQL() {
  return `
  SELECT t.uid AS uid, t.fid AS fid
  FROM (
    SELECT h.usuario_id AS uid, h.usu_familia_id AS fid, r.id AS rid,
      ROW_NUMBER() OVER (PARTITION BY h.usuario_id ORDER BY r.data_aplicacao DESC, r.id DESC) AS rn
    FROM roteiro_responder r
    JOIN usuario_has_usu_familia h ON h.id = r.usuario_has_usu_familia_id
    JOIN usuario ub ON ub.id = h.usuario_id
      AND (ub.excluido = 0 OR ub.excluido IS NULL) /* CORE_RULE:excluido_ativo@2 table=ub */
      AND ub.perfil_id IN (${PERFIL_CRIANCA_IDS_SQL}) /* CORE_RULE:crianca_definicao@1 */
      AND ub.data_nascimento > DATE_SUB(CURDATE(), INTERVAL 7 YEAR)
    WHERE (r.excluido = 0 OR r.excluido IS NULL) /* CORE_RULE:excluido_ativo@2 table=r */
      AND r.roteiro_parecer_id = 54 AND r.data_aplicacao <= CURDATE()
      AND r.status = 'Finalizado'
      AND h.usuario_id IN (
        SELECT h2.usuario_id FROM roteiro_resposta p2
        JOIN roteiro_responder r2 ON r2.id = p2.roteiro_responder_id
        JOIN usuario_has_usu_familia h2 ON h2.id = r2.usuario_has_usu_familia_id
        WHERE p2.roteiro_escolha_id = 995 AND (p2.excluido = 0 OR p2.excluido IS NULL) /* CORE_RULE:excluido_ativo@2 table=p2 */
          AND (r2.excluido = 0 OR r2.excluido IS NULL) /* CORE_RULE:excluido_ativo@2 table=r2 */
          AND r2.roteiro_parecer_id = 54 AND r2.status = 'Finalizado')
  ) t
  WHERE t.rn = 1 AND EXISTS (
    SELECT 1 FROM roteiro_resposta p
    WHERE p.roteiro_responder_id = t.rid AND p.roteiro_escolha_id = 995
      AND (p.excluido = 0 OR p.excluido IS NULL)) /* CORE_RULE:excluido_ativo@2 table=p */`
}
const criancasBpcPorFamiliaSQL = () => `SELECT b.fid AS fid, COUNT(DISTINCT b.uid) AS cnt FROM (${criancasBpcBaseSQL()}) b GROUP BY b.fid`
const criancasBpcUidsSQL = () => `SELECT DISTINCT b.uid AS uid FROM (${criancasBpcBaseSQL()}) b`

module.exports = {
  CRIANCA_FELIZ_IDS_SQL, idadeMaxCriancaSQL, criancasBpcPorFamiliaSQL, criancasBpcUidsSQL,
  ASSISTENCIA_CIDADES_EXCLUIDAS, ASSISTENCIA_CIDADES_EXCLUIDAS_SQL, visitadoraMesmaCidadeSQL,
  getVisitadoraIds, familiaComVisitadoraSQL,
}
