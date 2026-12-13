import { STATUS } from '../lib/util'

// Status sempre com ícone + texto, nunca só com cor.
export default function StatusBadge({ reserva }) {
  const vencida =
    reserva.status === 'aguardando_pagamento' && reserva.expira_em && new Date(reserva.expira_em) <= new Date()
  const s = STATUS[vencida ? 'expirada' : reserva.status] ?? STATUS.cancelada
  return (
    <span className={`badge ${s.cls}`}>
      <span aria-hidden="true">{s.icone}</span> {s.rotulo}
    </span>
  )
}
