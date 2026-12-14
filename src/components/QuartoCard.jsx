import { Link } from 'react-router-dom'
import { moeda } from '../lib/util'
import Icone from './Icone.jsx'

// Cartão de quarto: foto, capacidade, resumo, preço e botões. Clicar leva à página do quarto.
export default function QuartoCard({ quarto, noites, onReservar }) {
  const total = noites > 0 ? Number(quarto.diaria) * noites : null
  const foto = quarto.fotos?.[0]
  const [numero, resto] = quarto.nome.includes('·') ? quarto.nome.split('·').map((s) => s.trim()) : [quarto.nome, '']

  return (
    <article className="quarto-card">
      <Link to={`/quartos/${quarto.id}`} className="quarto-foto" aria-label={`Ver detalhes: ${quarto.nome}`}>
        {foto ? <img src={foto} alt={`${quarto.nome}: foto principal`} loading="lazy" /> : <div className="sem-foto">Sem foto</div>}
        <span className="selo"><Icone nome="users" tamanho={14} /> até {quarto.capacidade}</span>
      </Link>
      <div className="quarto-corpo">
        <p className="eyebrow">{numero}</p>
        <h3><Link to={`/quartos/${quarto.id}`}>{resto || quarto.nome}</Link></h3>
        <p className="quarto-resumo">{quarto.descricao}</p>
        {quarto.comodidades?.length > 0 && (
          <ul className="chips">{quarto.comodidades.slice(0, 3).map((c) => <li key={c}>{c}</li>)}</ul>
        )}
        <div className="quarto-rodape">
          <p className="preco">{moeda(quarto.diaria)} <span>/ noite</span></p>
          {total !== null && <p className="total">{noites} {noites === 1 ? 'noite' : 'noites'}: <strong>{moeda(total)}</strong></p>}
          {onReservar
            ? <button type="button" className="btn" onClick={() => onReservar(quarto)}>Reservar</button>
            : <Link className="btn secundario" to={`/quartos/${quarto.id}`}>Ver detalhes <Icone nome="seta" tamanho={16} /></Link>}
        </div>
      </div>
    </article>
  )
}
