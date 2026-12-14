import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useSite } from '../context/Site.jsx'
import { hojeISO, mensagemErro, moeda, noitesEntre, somarDias } from '../lib/util'
import { ARREDORES, REGRAS } from '../lib/demo'
import QuartoCard from '../components/QuartoCard.jsx'
import Campo from '../components/Campo.jsx'
import Icone from '../components/Icone.jsx'
import Tabs from '../components/Tabs.jsx'

export default function QuartoDetalhe() {
  const { id } = useParams()
  const { quartos, demo } = useSite()
  const nav = useNavigate()
  const quarto = quartos.find((q) => q.id === id)
  const [foto, setFoto] = useState(0)
  const [ini, setIni] = useState('')
  const [fim, setFim] = useState('')
  const [n, setN] = useState(2)
  const [erro, setErro] = useState('')
  const [busy, setBusy] = useState(false)
  const hoje = hojeISO()

  useEffect(() => { setFoto(0); setErro('') }, [id])

  if (!quarto) {
    return (
      <div className="container estreito secao">
        <h1>Quarto não encontrado</h1>
        <p>Esse quarto não existe ou não está mais disponível.</p>
        <Link className="btn" to="/quartos">Ver todos os quartos</Link>
      </div>
    )
  }

  const noites = noitesEntre(ini, fim)
  const fotos = quarto.fotos ?? []
  const outros = quartos.filter((q) => q.id !== quarto.id).slice(0, 3)
  const [numero, titulo] = quarto.nome.includes('·') ? quarto.nome.split('·').map((s) => s.trim()) : ['Quarto', quarto.nome]

  async function reservar(e) {
    e.preventDefault()
    setErro('')
    if (!ini || !fim) return setErro('Escolha as datas de entrada e de saída.')
    if (noites < 1) return setErro('A saída precisa ser depois da entrada.')
    if (n > quarto.capacidade) return setErro(`Este quarto aceita até ${quarto.capacidade} hóspedes.`)
    if (demo) return setErro('Este é um quarto de demonstração. Cadastre os quartos reais para ativar as reservas.')
    setBusy(true)
    const { data, error } = await supabase.rpc('quartos_disponiveis', { p_check_in: ini, p_check_out: fim, p_hospedes: n })
    setBusy(false)
    if (error) return setErro(mensagemErro(error))
    if (!(data ?? []).some((q) => q.id === quarto.id)) return setErro('Este quarto não está livre nessas datas. Tente outro período.')
    nav(`/reservar?${new URLSearchParams({ quarto: quarto.id, in: ini, out: fim, n: String(n) })}`)
  }

  const abas = [
    { id: 'desc', rotulo: 'Descrição', icone: 'bed', conteudo: (
      <>
        <p className="lead">{quarto.descricao}</p>
        <p>Capacidade para até <strong>{quarto.capacidade}</strong> {quarto.capacidade === 1 ? 'pessoa' : 'pessoas'}. O café da manhã caseiro está incluso na diária.</p>
      </>
    ) },
    { id: 'comod', rotulo: 'Comodidades', icone: 'star', conteudo: (
      <ul className="comodidades grande">
        {(quarto.comodidades?.length ? quarto.comodidades : ['Wi-Fi']).map((c) => <li key={c}><Icone nome="check" tamanho={16} /> {c}</li>)}
      </ul>
    ) },
    { id: 'regras', rotulo: 'Regras da casa', icone: 'shield', conteudo: <ul className="regras">{REGRAS.map((r) => <li key={r}>{r}</li>)}</ul> },
    { id: 'local', rotulo: 'Como chegar', icone: 'map', conteudo: (
      <>
        <p>Rua das Flores, 123 · Centro (endereço provisório). A 5 minutos do centro histórico e a 10 minutos da rodoviária.</p>
        <ul className="arredores compacto">
          {ARREDORES.slice(0, 3).map((a) => <li key={a.titulo}><span className="circulo"><Icone nome={a.icone} /></span><div><strong>{a.titulo}</strong><p>{a.texto}</p></div></li>)}
        </ul>
      </>
    ) },
  ]

  return (
    <div className="container secao">
      <nav aria-label="Você está em" className="migalhas">
        <Link to="/">Início</Link> <span aria-hidden="true">/</span> <Link to="/quartos">Quartos</Link> <span aria-hidden="true">/</span> <span aria-current="page">{numero}</span>
      </nav>

      <div className="detalhe-grade">
        <div>
          <div className="galeria">
            {fotos.length > 0
              ? <img className="galeria-principal" src={fotos[foto]} alt={`${quarto.nome}: foto ${foto + 1} de ${fotos.length}`} />
              : <div className="galeria-principal sem-foto">Sem foto</div>}
            {fotos.length > 1 && (
              <div className="miniaturas">
                {fotos.map((f, i) => (
                  <button key={f} type="button" onClick={() => setFoto(i)} aria-label={`Ver foto ${i + 1}`} aria-pressed={i === foto}>
                    <img src={f} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <p className="eyebrow">{numero}</p>
          <h1>{titulo}</h1>
          <ul className="chips grande">
            <li><Icone nome="users" tamanho={16} /> até {quarto.capacidade} {quarto.capacidade === 1 ? 'pessoa' : 'pessoas'}</li>
            <li><Icone nome="coffee" tamanho={16} /> café da manhã incluso</li>
            <li><Icone nome="wifi" tamanho={16} /> Wi-Fi</li>
          </ul>
          <Tabs abas={abas} rotulo={`Informações do ${numero}`} />
        </div>

        <aside className="reserva-card" aria-label="Reservar este quarto">
          <p className="preco grande">{moeda(quarto.diaria)} <span>/ noite</span></p>
          <form className="form" onSubmit={reservar} noValidate>
            <Campo label="Entrada" id="d-ini" type="date" min={hoje} value={ini}
              onChange={(e) => { setIni(e.target.value); if (fim && e.target.value >= fim) setFim('') }} />
            <Campo label="Saída" id="d-fim" type="date" min={ini ? somarDias(ini, 1) : hoje} value={fim} onChange={(e) => setFim(e.target.value)} />
            <Campo label="Hóspedes" id="d-n" type="number" min="1" max={quarto.capacidade} value={n}
              onChange={(e) => setN(Math.max(1, Number(e.target.value) || 1))} />
            {noites > 0 && (
              <dl className="mini-total">
                <div><dt>{moeda(quarto.diaria)} × {noites} {noites === 1 ? 'noite' : 'noites'}</dt><dd>{moeda(Number(quarto.diaria) * noites)}</dd></div>
                <div className="total-linha"><dt>Total</dt><dd>{moeda(Number(quarto.diaria) * noites)}</dd></div>
              </dl>
            )}
            {erro && <p className="erro" role="alert">{erro}</p>}
            <button className="btn urgente grande" disabled={busy}>{busy ? 'Verificando…' : 'Reservar este quarto'}</button>
          </form>
          <p className="nota">Você só paga depois de escolher a forma de pagamento. Pix confirma na hora.</p>
        </aside>
      </div>

      {outros.length > 0 && (
        <section className="secao-curta" aria-labelledby="h-outros">
          <h2 id="h-outros">Outros quartos</h2>
          <div className="grade-quartos">{outros.map((q) => <QuartoCard key={q.id} quarto={q} noites={0} />)}</div>
        </section>
      )}
    </div>
  )
}
