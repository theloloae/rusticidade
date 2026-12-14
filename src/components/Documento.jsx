import { Link } from 'react-router-dom'

// Estrutura das páginas jurídicas: título, índice lateral e seções numeradas.
export default function Documento({ titulo, atualizado, secoes, children }) {
  return (
    <>
      <header className="topo-pagina">
        <div className="container">
          <p className="eyebrow claro">Documento legal</p>
          <h1>{titulo}</h1>
          <p className="lead">Última atualização: {atualizado}</p>
        </div>
      </header>
      <div className="container secao documento">
        <aside className="indice" aria-label="Índice do documento">
          <p className="indice-titulo">Neste documento</p>
          <ol>{secoes.map((s, i) => <li key={s.id}><a href={`#${s.id}`}>{s.titulo}</a></li>)}</ol>
          <p className="indice-links"><Link to="/termos">Termos de Uso</Link> · <Link to="/privacidade">Privacidade</Link></p>
        </aside>
        <article className="documento-texto">
          <p className="aviso">Texto-modelo provisório. Antes de publicar o site, peça a um advogado para revisar e completar com os dados reais do hostel (razão social, CNPJ, endereço e contatos).</p>
          {children}
        </article>
      </div>
    </>
  )
}
