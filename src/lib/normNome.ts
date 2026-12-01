/** Normaliza nome de cidade pra casar fontes diferentes (mapa NM_MUN × end_cidade.nome × caches externos):
 *  sem espaço nas pontas, maiúsculo, sem acento. Módulo puro (sem fs) — serve pra componente e rota. */
export function normNome(s: string) {
  return (s || '').trim().toUpperCase().normalize('NFD').replace(/\p{Diacritic}/gu, '')
}
