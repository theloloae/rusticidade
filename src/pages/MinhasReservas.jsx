import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { FORMA, dataBR, mensagemErro, moeda } from '../lib/util'
import StatusBadge from '../components/StatusBadge.jsx'
import PagamentoInfo from '../components/PagamentoInfo.jsx'

export default function MinhasReservas() {
  const [lista, setLista] = useState(null)
  const [erro, setErro] = useState('')

  const carregar = useCallback(async () => {
    const { data, error } = await supabase
      .from('reservas').select('*, quartos(nome)').order('criado_em', { ascending: false })
    if (error) setErro(mensagemErro(error))
    setLista(data ?? [])
  }, [])
  useEffect(() => { carregar() }, [carregar])

  async function cancelar(id) {
    if (!window.confirm('Cancelar esta reserva? O quarto será liberado.')) return
    const { error } = await supabase.rpc('cancelar_minha_reserva', { p_id: id })
    if (error) setErro(mensagemErro(error))
    carregar()
  }

  if (!lista) return <p className="centro" role="status">Carregando…</p>

  return (
    <div className="container secao">
      <h1>Minhas reservas</h1>
      {erro && <p className="erro" role="alert">{erro}</p>}
      {lista.length === 0 && (
        <p>Você ainda não tem reservas. <Link to="/">Escolher datas</Link></p>
      )}
      <div className="lista-cards">
        {lista.map((r) => {
          const vigente = r.status === 'aguardando_pagamento' && new Date(r.expira_em) > new Date()
          const retomar = `/reservar?${new URLSearchParams({ quarto: r.quarto_id, in: r.check_in, out: r.check_out, n: String(r.hospedes) })}`
          return (
            <article key={r.id} className="card comprovante">
              <header className="linha-entre">
                <h2>{r.quartos?.nome ?? 'Quarto'}</h2>
                <StatusBadge reserva={r} />
              </header>
              <dl>
                <div><dt>Entrada</dt><dd>{dataBR(r.check_in)}</dd></div>
                <div><dt>Saída</dt><dd>{dataBR(r.check_out)}</dd></div>
                <div><dt>Hóspedes</dt><dd>{r.hospedes}</dd></div>
                <div><dt>Total</dt><dd>{moeda(r.valor_total)}</dd></div>
                {r.forma_pagamento && <div><dt>Pagamento</dt><dd>{FORMA[r.forma_pagamento]}</dd></div>}
                <div><dt>Código</dt><dd>{r.id.slice(0, 8).toUpperCase()}</dd></div>
              </dl>
              {vigente && r.pagamento_dados && <PagamentoInfo dados={r.pagamento_dados} />}
              <div className="acoes no-print">
                {vigente && <Link className="btn" to={retomar}>Ir para o pagamento</Link>}
                {vigente && <button type="button" className="btn secundario" onClick={() => cancelar(r.id)}>Cancelar reserva</button>}
                {r.status === 'confirmada' && (
                  <button type="button" className="btn secundario" onClick={() => window.print()}>Imprimir comprovante</button>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
