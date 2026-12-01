'use client'

import { useEffect, useMemo, useState } from 'react'
import { Check, X } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { authFetch } from '@/lib/authFetch'
import type { RelDoc } from './RelatoriosMenu'

/*
 * "Quem pode ver" de um relatório do menu Relatórios — só admin (o ícone só aparece pra ele). Lê/grava o MESMO controle de ferramentas de
 * Admin › Ferramentas (/api/access-tools, role_tools): uma linha por papel, uma coluna por ferramenta do relatório. Ferramenta com duas
 * capas (rel-x e rel-x-pi) ganha uma lista Pacto / PI / Ambas; as demais, uma caixinha. Grava na hora (sem botão salvar). `admin` sempre vê tudo.
 */

interface ToolInfo { id: string; label: string }
interface Grant { role_id: string; tool_id: string }
type Modo = 'nenhum' | 'pacto' | 'pi' | 'ambas'

async function headers(): Promise<Record<string, string>> {
  const { data: { session } } = await supabase.auth.getSession()
  return { 'Content-Type': 'application/json', ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}) }
}

export default function AcessoRelatorioModal({ doc, onClose }: { doc: RelDoc; onClose: () => void }) {
  const [tools, setTools] = useState<ToolInfo[]>([])
  const [roles, setRoles] = useState<{ id: string; label: string }[]>([])
  const [grants, setGrants] = useState<Grant[]>([])
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(true)

  const base = useMemo(() => [...new Set(doc.acoes.map(a => a.tool ?? doc.tool).filter(Boolean) as string[])].map(s => s.replace(/-pi$/, '')), [doc])

  const load = async () => {
    const res = await authFetch('/api/access-tools', { headers: await headers(), cache: 'no-store' })
    const j = await res.json()
    if (!res.ok) { setErro(j.error ?? 'Erro ao carregar'); setCarregando(false); return }
    setTools(j.tools); setRoles(j.roles); setGrants(j.roleTools); setCarregando(false)
  }
  // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial via fetch: o setState vem da resposta, não do corpo do efeito
  useEffect(() => { load() }, [])
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [onClose])

  const tem = (roleId: string, toolId: string) => grants.some(g => g.role_id === roleId && g.tool_id === toolId)
  const info = (id: string) => tools.find(t => t.id === id)
  const temPi = (id: string) => tools.some(t => t.id === `${id}-pi`)
  const temPacto = (id: string) => tools.some(t => t.id === id)

  const gravar = async (roleId: string, mudancas: { tool_id: string; enabled: boolean }[]) => {
    setErro('')
    // otimista: a célula muda na hora; recarrega no fim pra confirmar o que o servidor gravou
    setGrants(g => {
      let n = g
      for (const m of mudancas) n = m.enabled ? [...n.filter(x => !(x.role_id === roleId && x.tool_id === m.tool_id)), { role_id: roleId, tool_id: m.tool_id }] : n.filter(x => !(x.role_id === roleId && x.tool_id === m.tool_id))
      return n
    })
    const h = await headers()
    const rs = await Promise.all(mudancas.map(m => authFetch('/api/access-tools', { method: 'PATCH', headers: h, body: JSON.stringify({ role_id: roleId, ...m }) })))
    if (rs.some(r => !r.ok)) setErro('Alguma alteração não foi salva — confira a lista.')
    await load()
  }

  const rotuloColuna = (id: string) => (info(id)?.label ?? id).replace(/^Painel [^·]+·\s*/, '')

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" style={{ background: 'rgba(15,23,42,.35)' }} onMouseDown={onClose}>
      <div className="relative w-max max-w-[94vw] max-h-[88vh] overflow-auto rounded-xl border border-border bg-white shadow-elev-3 p-5" onMouseDown={e => e.stopPropagation()}>
        <button onClick={onClose} aria-label="Fechar" title="Fechar (Esc)"
          className="absolute top-3 right-3 flex items-center justify-center rounded-md border border-slate-300 bg-white text-slate-600 shadow-sm hover:bg-slate-100" style={{ width: 28, height: 28 }}>
          <X className="w-4 h-4" strokeWidth={2.5} />
        </button>
        <div className="pr-10">
          <div className="uppercase font-extrabold" style={{ fontSize: 12, letterSpacing: '0.08em', color: '#1B3A6B' }}>Quem pode ver</div>
          <div className="font-bold text-slate-800 mt-1" style={{ fontSize: 14 }}>{doc.nome}</div>
          <div className="text-slate-400 mt-0.5" style={{ fontSize: 12 }}>Vale na hora. O papel Admin sempre vê tudo.</div>
        </div>

        {erro && <p className="mt-3 text-xs text-red-600">{erro}</p>}
        {carregando ? <p className="mt-4 text-xs text-slate-400">Carregando…</p> : (
          <table className="mt-4 text-sm border-collapse">
            <thead>
              <tr className="text-xs font-semibold uppercase tracking-wide text-slate-400 border-b border-border">
                <th className="py-2 pr-6 text-left">Papel</th>
                {base.map(id => <th key={id} className="py-2 px-3 text-center whitespace-nowrap">{base.length > 1 ? rotuloColuna(id) : temPacto(id) || !temPi(id) ? 'Acesso' : 'Acesso (só capa PI)'}</th>)}
              </tr>
            </thead>
            <tbody>
              {roles.map(r => (
                <tr key={r.id} className="border-b border-dashed border-border last:border-0">
                  <td className="py-2 pr-6 font-medium text-slate-700 whitespace-nowrap">{r.label}</td>
                  {base.map(id => {
                    const duas = temPacto(id) && temPi(id)
                    const soPi = !temPacto(id) && temPi(id) // relatório que só existe na capa Primeira Infância (ex.: Profissionais e atendimentos)
                    const alvo = soPi ? `${id}-pi` : id
                    const p = tem(r.id, alvo), q = duas && tem(r.id, `${id}-pi`)
                    const modo: Modo = duas ? (p && q ? 'ambas' : p ? 'pacto' : q ? 'pi' : 'nenhum') : p ? 'ambas' : 'nenhum'
                    return (
                      <td key={id} className="py-2 px-3 text-center">
                        {duas ? (
                          <select value={modo}
                            onChange={e => { const m = e.target.value as Modo; gravar(r.id, [{ tool_id: id, enabled: m === 'pacto' || m === 'ambas' }, { tool_id: `${id}-pi`, enabled: m === 'pi' || m === 'ambas' }]) }}
                            className={`rounded-md border px-1.5 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-accent/50 ${modo === 'nenhum' ? 'text-slate-400 border-navy/15' : modo === 'ambas' ? 'text-navy border-accent/40 bg-accent/10 font-semibold' : 'text-emerald-700 border-emerald-300 bg-emerald-50 font-semibold'}`}>
                            <option value="nenhum">—</option>
                            <option value="pacto">Pacto</option>
                            <option value="pi">Primeira Infância</option>
                            <option value="ambas">Ambas</option>
                          </select>
                        ) : (
                          <button type="button" onClick={() => gravar(r.id, [{ tool_id: alvo, enabled: !p }])}
                            title={p ? `Revogar acesso de ${r.label}` : `Liberar para ${r.label}`}
                            className={`inline-flex items-center justify-center w-5 h-5 rounded transition-colors ${p ? 'bg-accent text-white hover:bg-accent/80' : 'border border-navy/20 text-transparent hover:border-accent/50 hover:bg-accent/5'}`}>
                            <Check className="h-3 w-3" />
                          </button>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
