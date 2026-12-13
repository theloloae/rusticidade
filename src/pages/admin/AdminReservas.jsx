import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { FORMA, STATUS, dataBR, hojeISO, mensagemErro, moeda, noitesEntre, somarDias } from '../../lib/util'
import StatusBadge from '../../components/StatusBadge.jsx'
import Campo from '../../components/Campo.jsx'

const vazio = { quarto: '', ini: '', fim: '', hospedes: 1, valor: '', obs: '' }

export default function AdminReservas() {
  const [lista, setLista] = useState([])
  const [quartos, setQuartos] = useState([])
  const [filtro, setFiltro] = useState('todas')
  const [form, setForm] = useState(vazio)
  const [erro, setErro] = useState('')
  const [ok, setOk] = useState('')
  const [busy, setBusy] = useState(false)

  const carregar = useCallback(async () => {
    const [r, q] = await Promise.all([
      supabase.from('reservas').select('*, quartos(nome), profiles(nome_completo, whatsapp, email)').order('check_in', { ascending: false }),
      supabase.from('quartos').select('id, nome').order('nome'),
    ])
    if (r.error) setErro(mensagemErro(r.error))
    setLista(r.data ?? [])
    setQuartos(q.data ?? [])
  }, [])
  useEffect(() => { carregar() }, [carregar])

  async function agir(promessa, sucesso) {
    setErro(''); setOk('')
    const { error } = await promessa
    if (error) {
      setErro(error.code === '23P01' ? 'Essas datas já estão ocupadas por outra reserva ou bloqueio.' : mensagemErro(error))
    } else if (sucesso) setOk(sucesso)
    carregar()
  }

  const confirmar = (r) => agir(
    supabase.from('reservas').update({
      status: 'confirmada', expira_em: null, observacao: null, forma_pagamento: r.forma_pagamento ?? 'balcao',
    }).eq('id', r.id), 'Reserva confirmada.')

  const cancelar = (r) => {
    if (!window.confirm('Cancelar esta reserva? As datas voltam a ficar livres no site.')) return
    agir(supabase.from('reservas').update({ status: 'cancelada', expira_em: null, observacao: 'cancelada pelo admin' }).eq('id', r.id), 'Reserva cancelada.')
  }

  const remover = (r) => {
    if (!window.confirm('Remover esta reserva de vez? Isso apaga o registro e não pode ser desfeito.')) return
    agir(supabase.from('reservas').delete().eq('id', r.id), 'Reserva removida.')
  }

  async function bloquear(e) {
    e.preventDefault()
    setErro(''); setOk('')
    if (!form.quarto) return setErro('Escolha o quarto.')
    if (noitesEntre(form.ini, form.fim) < 1) return setErro('A saída precisa ser depois da entrada.')
    setBusy(true)
    const { error } = await supabase.rpc('bloquear_datas', {
      p_quarto: form.quarto, p_check_in: form.ini, p_check_out: form.fim,
      p_observacao: form.obs || null, p_hospedes: Number(form.hospedes) || 1, p_valor: Number(form.valor) || 0,
    })
    setBusy(false)
    if (error) return setErro(mensagemErro(error))
    setOk('Datas bloqueadas.')
    setForm(vazio)
    carregar()
  }

  const visiveis = lista.filter((r) => {
    if (filtro === 'todas') return true
    const vencida = r.status === 'aguardando_pagamento' && new Date(r.expira_em) <= new Date()
    return filtro === 'expirada' ? vencida : r.status === filtro && !vencida
  })
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  return (
    <>
      {erro && <p className="erro" role="alert">{erro}</p>}
      {ok && <p className="ok-msg" role="status">{ok}</p>}

      <section className="card" aria-labelledby="h-bloq">
        <h2 id="h-bloq">Bloquear datas (telefone, balcão ou manutenção)</h2>
        <form className="form grade-form" onSubmit={bloquear} noValidate>
          <Campo label="Quarto" id="bl-q">
            <select id="bl-q" value={form.quarto} onChange={set('quarto')}>
              <option value="">Escolha…</option>
              {quartos.map((q) => <option key={q.id} value={q.id}>{q.nome}</option>)}
            </select>
          </Campo>
          <Campo label="Entrada" id="bl-i" type="date" min={hojeISO()} value={form.ini} onChange={set('ini')} />
          <Campo label="Saída" id="bl-f" type="date" min={form.ini ? somarDias(form.ini, 1) : hojeISO()} value={form.fim} onChange={set('fim')} />
          <Campo label="Hóspedes" id="bl-h" type="number" min="1" value={form.hospedes} onChange={set('hospedes')} />
          <Campo label="Valor combinado (R$)" id="bl-v" type="number" min="0" step="0.01" value={form.valor} onChange={set('valor')} />
          <Campo label="Observação (nome e telefone)" id="bl-o" value={form.obs} onChange={set('obs')} />
          <button className="btn" disabled={busy}>{busy ? 'Salvando…' : 'Bloquear datas'}</button>
        </form>
      </section>

      <section aria-labelledby="h-lista" className="secao-curta">
        <div className="linha-entre">
          <h2 id="h-lista">Todas as reservas</h2>
          <Campo label="Mostrar" id="f-st">
            <select id="f-st" value={filtro} onChange={(e) => setFiltro(e.target.value)}>
              <option value="todas">Todas</option>
              {Object.entries(STATUS).filter(([k]) => k !== 'expirada').map(([k, s]) => <option key={k} value={k}>{s.rotulo}</option>)}
              <option value="expirada">Expirada</option>
            </select>
          </Campo>
        </div>
        <div className="tabela-rolagem">
          <table className="tabela">
            <thead>
              <tr>
                <th scope="col">Hóspede</th><th scope="col">Quarto</th><th scope="col">Entrada</th><th scope="col">Saída</th>
                <th scope="col">Valor</th><th scope="col">Pagamento</th><th scope="col">Status</th><th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              {visiveis.map((r) => {
                const vencida = r.status === 'aguardando_pagamento' && new Date(r.expira_em) <= new Date()
                return (
                  <tr key={r.id}>
                    <td>
                      {r.profiles?.nome_completo ?? '—'}
                      {r.profiles?.whatsapp && <small>{r.profiles.whatsapp}</small>}
                      {r.observacao && <small>{r.observacao}</small>}
                    </td>
                    <td>{r.quartos?.nome}</td>
                    <td>{dataBR(r.check_in)}</td>
                    <td>{dataBR(r.check_out)}</td>
                    <td>{moeda(r.valor_total)}</td>
                    <td>{r.forma_pagamento ? FORMA[r.forma_pagamento] : '—'}</td>
                    <td><StatusBadge reserva={r} /></td>
                    <td className="acoes-col">
                      {r.status === 'aguardando_pagamento' && !vencida && <button type="button" className="btn pequeno" onClick={() => confirmar(r)}>Confirmar</button>}
                      {r.status !== 'cancelada' && <button type="button" className="btn pequeno secundario" onClick={() => cancelar(r)}>Cancelar</button>}
                      <button type="button" className="btn pequeno perigo" onClick={() => remover(r)}>Remover</button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {visiveis.length === 0 && <p>Nenhuma reserva por aqui.</p>}
      </section>
    </>
  )
}
