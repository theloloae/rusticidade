import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { dataBR, hojeISO, mensagemErro, moeda, somarDias } from '../../lib/util'
import Tabs from '../../components/Tabs.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'

const ativa = (r) => r.status !== 'aguardando_pagamento' || new Date(r.expira_em) > new Date()
const nome = (r) => r.profiles?.nome_completo ?? r.observacao ?? 'Bloqueio'

function Lista({ itens, vazio, data }) {
  if (!itens.length) return <p className="vazio">{vazio}</p>
  return (
    <ul className="lista-cards">
      {itens.map((r) => (
        <li key={r.id} className="card linha-entre" style={{ listStyle: 'none', marginBottom: 0 }}>
          <div>
            <strong>{dataBR(r[data])}</strong> · {nome(r)}
            <small>{r.quartos?.nome} · {r.hospedes} {r.hospedes === 1 ? 'hóspede' : 'hóspedes'}</small>
          </div>
          <StatusBadge reserva={r} />
        </li>
      ))}
    </ul>
  )
}

export default function AdminResumo() {
  const [reservas, setReservas] = useState([])
  const [totalQuartos, setTotalQuartos] = useState(0)
  const [erro, setErro] = useState('')
  const hoje = hojeISO()
  const limite = somarDias(hoje, 14)
  const mes = hoje.slice(0, 7)

  useEffect(() => {
    (async () => {
      const [r, q] = await Promise.all([
        supabase.from('reservas').select('*, quartos(nome), profiles(nome_completo)')
          .neq('status', 'cancelada').gte('check_out', hoje.slice(0, 7) + '-01').order('check_in'),
        supabase.from('quartos').select('id', { count: 'exact', head: true }).eq('ativo', true),
      ])
      if (r.error) setErro(mensagemErro(r.error))
      setReservas((r.data ?? []).filter(ativa))
      setTotalQuartos(q.count ?? 0)
    })()
  }, [hoje])

  const reais = reservas.filter((r) => r.status !== 'bloqueio_manual')
  const ocupadosHoje = reservas.filter((r) => r.status !== 'aguardando_pagamento' && r.check_in <= hoje && r.check_out > hoje)
  const entradas = reais.filter((r) => r.check_in >= hoje && r.check_in <= limite && r.status === 'confirmada')
  const saidas = reais.filter((r) => r.check_out >= hoje && r.check_out <= limite && r.status === 'confirmada')
  const pendentes = reservas.filter((r) => r.status === 'aguardando_pagamento')
  const receita = reais.filter((r) => r.status === 'confirmada' && r.check_in.startsWith(mes)).reduce((s, r) => s + Number(r.valor_total), 0)

  const abas = [
    { id: 'entradas', rotulo: `Entradas (${entradas.length})`, icone: 'calendar', conteudo: <Lista itens={entradas} data="check_in" vazio="Nenhuma entrada nos próximos 14 dias." /> },
    { id: 'saidas', rotulo: `Saídas (${saidas.length})`, icone: 'clock', conteudo: <Lista itens={saidas} data="check_out" vazio="Nenhuma saída nos próximos 14 dias." /> },
    { id: 'pend', rotulo: `Pendentes (${pendentes.length})`, icone: 'lock', conteudo: <Lista itens={pendentes} data="check_in" vazio="Nenhum pagamento pendente." /> },
  ]

  return (
    <>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="stats">
        <div className="stat"><span>Ocupação hoje</span><strong>{ocupadosHoje.length}/{totalQuartos}</strong><small>quartos ocupados</small></div>
        <div className="stat"><span>Entradas hoje</span><strong>{reais.filter((r) => r.check_in === hoje && r.status === 'confirmada').length}</strong><small>check-ins</small></div>
        <div className="stat"><span>Saídas hoje</span><strong>{reais.filter((r) => r.check_out === hoje && r.status === 'confirmada').length}</strong><small>check-outs</small></div>
        <div className="stat"><span>Pendentes</span><strong>{pendentes.length}</strong><small>aguardando pagamento</small></div>
        <div className="stat"><span>Receita do mês</span><strong>{moeda(receita)}</strong><small>reservas confirmadas</small></div>
      </div>
      <h2>Programação dos próximos 14 dias</h2>
      <Tabs abas={abas} rotulo="Programação" className="admin-tabs" />
    </>
  )
}
