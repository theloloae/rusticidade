import { useState } from 'react'
import { moeda } from '../lib/util'

export default function QuartoCard({ quarto, noites, onReservar }) {
  const [foto, setFoto] = useState(0)
  const fotos = quarto.fotos ?? []
  const total = noites > 0 ? Number(quarto.diaria) * noites : null

  return (
    <article className="quarto-card">
      <div className="quarto-fotos">
        {fotos.length > 0 ? (
          <img src={fotos[foto]} alt={`${quarto.nome}: foto ${foto + 1} de ${fotos.length}`} loading="lazy" />
        ) : (
          <div className="sem-foto">Sem foto</div>
        )}
        {fotos.length > 1 && (
          <div className="miniaturas">
            {fotos.map((f, n) => (
              <button key={f} type="button" onClick={() => setFoto(n)} aria-label={`Ver foto ${n + 1} de ${quarto.nome}`} aria-pressed={n === foto}>
                <img src={f} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="quarto-corpo">
        <h3>{quarto.nome}</h3>
        <p>{quarto.descricao}</p>
        <p className="meta">Até {quarto.capacidade} {quarto.capacidade === 1 ? 'pessoa' : 'pessoas'}</p>
        <p className="preco">{moeda(quarto.diaria)} <span>por noite</span></p>
        {total !== null && (
          <p className="total">
            {noites} {noites === 1 ? 'noite' : 'noites'}: <strong>{moeda(total)}</strong>
          </p>
        )}
        {onReservar ? (
          <button type="button" className="btn" onClick={() => onReservar(quarto)}>Reservar este quarto</button>
        ) : (
          <a className="btn secundario" href="#busca">Ver disponibilidade</a>
        )}
      </div>
    </article>
  )
}
