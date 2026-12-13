import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { somarDias } from '../../lib/util'

const dois = (n) => String(n).padStart(2, '0')
// A reserva ainda ocupa o quarto? (pendente vencida não ocupa)
const ativa = (r) => r.status !== 'aguardando_pagamento' || new Date(r.expira_em) > new Date()
const nomeDe = (r) => r.profiles?.nome_completo ?? r.observacao ?? 'Bloqueio'

// Cada dia mostra sempre ícone + texto (Livre / Ocupado / Pendente), nunca só cor.
const ESTADOS = {
  livre: { icone: '○', rotulo: 'Livre' },
  ocupado: { icone: '●', rotulo: 'Ocupado' },
  pendente: { icone: '◔', rotulo: 'Pendente' },
}

export default function AdminCalendario() {
  const hoje = new Date()
  const [mes, setMes] = useState({ a: hoje.getFullYear(), m: hoje.getMonth() })
  const [quartos, setQuartos] = useState([])
  const [reservas, setReservas] = useState([])

  useEffect(() => {
    supabase.from('quartos').select('id, nome, ativo').order('nome').then(({ data }) => setQuartos(data ?? []))
  }, [])

  const inicio = `${mes.a}-${dois(mes.m + 1)}-01`
  const qtdDias = new Date(mes.a, mes.m + 1, 0).getDate()
  const proximoMes = somarDias(inicio, qtdDias)
  const dias = Array.from({ length: qtdDias }, (_, i) => somarDias(inicio, i))

  useEffect(() => {
    let vivo = true
    supabase.from('reservas').select('*, profiles(nome_completo)')
      .neq('status', 'cancelada').lt('check_in', proximoMes).gt('check_out', inicio)
      .then(({ data }) => { if (vivo) setReservas((data ?? []).filter(ativa)) })
    return () => { vivo = false }
  }, [inicio, proximoMes])

  const mover = (d) => setMes(({ a, m }) => {
    const x = new Date(a, m + d, 1)
    return { a: x.getFullYear(), m: x.getMonth() }
  })
  const titulo = new Date(mes.a, mes.m, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })

  return (
    <section aria-labelledby="h-cal">
      <div className="linha-entre">
        <h2 id="h-cal" className="cap">{titulo}</h2>
        <div className="acoes">
          <button type="button" className="btn secundario" onClick={() => mover(-1)}>‹ Mês anterior</button>
          <button type="button" className="btn secundario" onClick={() => mover(1)}>Próximo mês ›</button>
        </div>
      </div>

      <ul className="legenda" aria-label="Legenda">
        {Object.values(ESTADOS).map((e) => <li key={e.rotulo}><span aria-hidden="true">{e.icone}</span> {e.rotulo}</li>)}
      </ul>

      <div className="tabela-rolagem">
        <table className="calendario">
          <caption className="so-leitor">Ocupação dos quartos em {titulo}</caption>
          <thead>
            <tr>
              <th scope="col">Dia</th>
              {quartos.map((q) => <th scope="col" key={q.id}>{q.nome}{!q.ativo && ' (inativo)'}</th>)}
            </tr>
          </thead>
          <tbody>
            {dias.map((dia) => (
              <tr key={dia}>
                <th scope="row">
                  {dia.slice(8)} <small>{new Date(`${dia}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'short' })}</small>
                </th>
                {quartos.map((q) => {
                  const r = reservas.find((x) => x.quarto_id === q.id && x.check_in <= dia && x.check_out > dia)
                  const saida = reservas.find((x) => x.quarto_id === q.id && x.check_out === dia)
                  const chave = !r ? 'livre' : r.status === 'aguardando_pagamento' ? 'pendente' : 'ocupado'
                  const e = ESTADOS[chave]
                  return (
                    <td key={q.id} className={`dia ${chave}`}>
                      <span className="estado"><span aria-hidden="true">{e.icone}</span> {e.rotulo}</span>
                      {r && <small>{r.check_in === dia ? 'Entrada: ' : ''}{nomeDe(r)}</small>}
                      {saida && <small>Saída: {nomeDe(saida)}</small>}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {quartos.length === 0 && <p>Cadastre um quarto na aba Quartos para ver o calendário.</p>}
    </section>
  )
}
