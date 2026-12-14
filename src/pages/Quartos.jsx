import { Link } from 'react-router-dom'
import { useSite } from '../context/Site.jsx'
import QuartoCard from '../components/QuartoCard.jsx'
import Tabs from '../components/Tabs.jsx'

export default function Quartos() {
  const { quartos } = useSite()

  const grade = (lista) => (
    lista.length === 0
      ? <p className="aviso">Nenhum quarto nesta categoria no momento.</p>
      : <div className="grade-quartos">{lista.map((q) => <QuartoCard key={q.id} quarto={q} noites={0} />)}</div>
  )
  const abas = [
    { id: 'todos', rotulo: `Todos (${quartos.length})`, icone: 'bed', conteudo: grade(quartos) },
    { id: 'casal', rotulo: 'Para 1 ou 2 pessoas', icone: 'heart', conteudo: grade(quartos.filter((q) => q.capacidade <= 2)) },
    { id: 'grupo', rotulo: 'Para 3 ou mais', icone: 'users', conteudo: grade(quartos.filter((q) => q.capacidade >= 3)) },
  ]

  return (
    <>
      <header className="topo-pagina">
        <div className="container">
          <p className="eyebrow claro">Hospedagem</p>
          <h1>Nossos quartos</h1>
          <p className="lead">Escolha o quarto ideal para a sua estadia. Todos incluem café da manhã caseiro e Wi-Fi.</p>
          <ul className="pilulas" aria-label="Ir direto para um quarto">
            {quartos.map((q) => <li key={q.id}><Link to={`/quartos/${q.id}`}>{q.nome.split('·')[0].trim()}</Link></li>)}
          </ul>
        </div>
      </header>
      <section className="container secao">
        <Tabs abas={abas} rotulo="Filtrar quartos" />
      </section>
    </>
  )
}
