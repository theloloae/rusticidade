import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useSite } from '../context/Site.jsx'
import { hojeISO, noitesEntre, somarDias, mensagemErro } from '../lib/util'
import Carrossel from '../components/Carrossel.jsx'
import QuartoCard from '../components/QuartoCard.jsx'
import Campo from '../components/Campo.jsx'

export default function Home() {
  const { config } = useSite()
  const nav = useNavigate()
  const hoje = hojeISO()
  const [ini, setIni] = useState('')
  const [fim, setFim] = useState('')
  const [n, setN] = useState(2)
  const [quartos, setQuartos] = useState([])       // lista geral (sem datas)
  const [resultado, setResultado] = useState(null) // null = ainda não buscou
  const [buscado, setBuscado] = useState({ ini: '', fim: '' })
  const [busy, setBusy] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => {
    supabase.from('quartos').select('*').eq('ativo', true).order('diaria').then(({ data }) => setQuartos(data ?? []))
  }, [])

  async function buscar(e) {
    e.preventDefault()
    setErro('')
    if (!ini || !fim) return setErro('Escolha as datas de entrada e de saída.')
    if (noitesEntre(ini, fim) < 1) return setErro('A saída precisa ser depois da entrada.')
    setBusy(true)
    const { data, error } = await supabase.rpc('quartos_disponiveis', { p_check_in: ini, p_check_out: fim, p_hospedes: n })
    setBusy(false)
    if (error) return setErro(mensagemErro(error))
    setBuscado({ ini, fim })
    setResultado(data ?? [])
  }

  function reservar(q) {
    nav(`/reservar?${new URLSearchParams({ quarto: q.id, in: buscado.ini, out: buscado.fim, n: String(n) })}`)
  }

  const noites = noitesEntre(buscado.ini, buscado.fim)
  const lista = resultado ?? quartos

  return (
    <>
      <Carrossel fotos={config.carrossel_fotos} frases={config.frases_destaque} nome={config.nome_hostel} />

      <div className="container">
        {config.comodidades.length > 0 && (
          <section aria-labelledby="h-comod" className="secao">
            <h2 id="h-comod">Comodidades</h2>
            <ul className="comodidades">
              {config.comodidades.map((c) => <li key={c}><span aria-hidden="true">✓</span> {c}</li>)}
            </ul>
          </section>
        )}

        <section id="busca" aria-labelledby="h-busca" className="secao">
          <h2 id="h-busca">Escolha suas datas</h2>
          <form className="busca" onSubmit={buscar} noValidate>
            <Campo label="Entrada" id="b-ini" type="date" min={hoje} value={ini}
              onChange={(e) => { setIni(e.target.value); if (fim && e.target.value >= fim) setFim('') }} />
            <Campo label="Saída" id="b-fim" type="date" min={ini ? somarDias(ini, 1) : hoje} value={fim}
              onChange={(e) => setFim(e.target.value)} />
            <Campo label="Hóspedes" id="b-n" type="number" min="1" max="20" value={n}
              onChange={(e) => setN(Math.max(1, Math.min(20, Number(e.target.value) || 1)))} />
            <button className="btn" disabled={busy}>{busy ? 'Buscando…' : 'Ver quartos livres'}</button>
          </form>
          {erro && <p className="erro" role="alert">{erro}</p>}
        </section>

        <section aria-labelledby="h-quartos" className="secao">
          <h2 id="h-quartos">
            {resultado ? 'Quartos livres no seu período' : 'Nossos quartos'}
          </h2>
          <div aria-live="polite">
            {resultado && resultado.length === 0 && (
              <p className="aviso">Nenhum quarto livre nesse período para {n} {n === 1 ? 'pessoa' : 'pessoas'}. Tente outras datas.</p>
            )}
            {!resultado && quartos.length === 0 && <p>Em breve, novidades por aqui.</p>}
          </div>
          <div className="grade-quartos">
            {lista.map((q) => (
              <QuartoCard key={q.id} quarto={q} noites={resultado ? noites : 0} onReservar={resultado ? reservar : null} />
            ))}
          </div>
        </section>
      </div>
    </>
  )
}
