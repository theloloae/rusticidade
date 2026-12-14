import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useSite } from '../context/Site.jsx'
import { hojeISO, noitesEntre, somarDias, mensagemErro } from '../lib/util'
import { AREAS, ARREDORES, DEPOIMENTOS, DIFERENCIAIS, FAQ } from '../lib/demo'
import Carrossel from '../components/Carrossel.jsx'
import QuartoCard from '../components/QuartoCard.jsx'
import Campo from '../components/Campo.jsx'
import Icone from '../components/Icone.jsx'
import Tabs from '../components/Tabs.jsx'
import Reveal from '../components/Reveal.jsx'

function Cabecalho({ eyebrow, titulo, texto, id }) {
  return (
    <div className="cabecalho-secao">
      <p className="eyebrow">{eyebrow}</p>
      <h2 id={id}>{titulo}</h2>
      {texto && <p className="lead">{texto}</p>}
    </div>
  )
}

export default function Home() {
  const { config, quartos, demo } = useSite()
  const nav = useNavigate()
  const hoje = hojeISO()
  const [ini, setIni] = useState('')
  const [fim, setFim] = useState('')
  const [n, setN] = useState(2)
  const [resultado, setResultado] = useState(null) // null = ainda não buscou
  const [buscado, setBuscado] = useState({ ini: '', fim: '' })
  const [busy, setBusy] = useState(false)
  const [erro, setErro] = useState('')

  async function buscar(e) {
    e.preventDefault()
    setErro('')
    if (!ini || !fim) return setErro('Escolha as datas de entrada e de saída.')
    if (noitesEntre(ini, fim) < 1) return setErro('A saída precisa ser depois da entrada.')
    if (demo) return setErro('A busca por datas funciona assim que os quartos reais forem cadastrados no sistema.')
    setBusy(true)
    const { data, error } = await supabase.rpc('quartos_disponiveis', { p_check_in: ini, p_check_out: fim, p_hospedes: n })
    setBusy(false)
    if (error) return setErro(mensagemErro(error))
    setBuscado({ ini, fim })
    setResultado(data ?? [])
    setTimeout(() => document.getElementById('resultado')?.scrollIntoView({ behavior: 'smooth' }), 60)
  }

  const reservar = (q) => nav(`/reservar?${new URLSearchParams({ quarto: q.id, in: buscado.ini, out: buscado.fim, n: String(n) })}`)
  const noites = noitesEntre(buscado.ini, buscado.fim)

  const abasExperiencias = [
    {
      id: 'quartos', rotulo: 'Quartos', icone: 'bed',
      conteudo: (
        <div className="exp-grade">
          <div>
            <h3>Descanso de verdade</h3>
            <p>Do quarto coletivo à suíte para a família toda, todos têm roupa de cama limpa, boa ventilação e muita luz natural. Escolha o que combina com a sua viagem.</p>
            <ul className="lista-links">
              {quartos.map((q) => <li key={q.id}><Link to={`/quartos/${q.id}`}>{q.nome} <Icone nome="seta" tamanho={16} /></Link></li>)}
            </ul>
          </div>
          <img className="exp-img" src={quartos[0]?.fotos?.[1] || '/img/quarto-1-b.svg'} alt="Cantinho de leitura com poltrona e janela grande" loading="lazy" />
        </div>
      ),
    },
    {
      id: 'areas', rotulo: 'Áreas comuns', icone: 'coffee',
      conteudo: (
        <div className="areas-grade">
          {AREAS.map((a) => (
            <figure key={a.titulo} className="area">
              <img src={a.img} alt={`${a.titulo}: ilustração provisória`} loading="lazy" />
              <figcaption><strong>{a.titulo}</strong><span>{a.texto}</span></figcaption>
            </figure>
          ))}
        </div>
      ),
    },
    {
      id: 'arredores', rotulo: 'Arredores', icone: 'map',
      conteudo: (
        <ul className="arredores">
          {ARREDORES.map((a) => (
            <li key={a.titulo}><span className="circulo"><Icone nome={a.icone} /></span><div><strong>{a.titulo}</strong><p>{a.texto}</p></div></li>
          ))}
        </ul>
      ),
    },
  ]

  return (
    <>
      <Carrossel fotos={config.carrossel_fotos} frases={config.frases_destaque} nome={config.nome_hostel}>
        <p className="eyebrow claro">Hostel de família</p>
        <h1>Seu cantinho de descanso, com jeito de casa.</h1>
        <div className="hero-botoes">
          <a className="btn urgente grande-btn" href="#busca">Escolher datas</a>
          <Link className="btn vidro grande-btn" to="/quartos">Conhecer os quartos</Link>
        </div>
      </Carrossel>

      <div className="container busca-flutuante">
        <section id="busca" aria-labelledby="h-busca" className="busca-card">
          <h2 id="h-busca" className="so-leitor">Buscar quartos livres</h2>
          <form className="busca" onSubmit={buscar} noValidate>
            <Campo label="Entrada" id="b-ini" type="date" min={hoje} value={ini}
              onChange={(e) => { setIni(e.target.value); if (fim && e.target.value >= fim) setFim('') }} />
            <Campo label="Saída" id="b-fim" type="date" min={ini ? somarDias(ini, 1) : hoje} value={fim} onChange={(e) => setFim(e.target.value)} />
            <Campo label="Hóspedes" id="b-n" type="number" min="1" max="20" value={n}
              onChange={(e) => setN(Math.max(1, Math.min(20, Number(e.target.value) || 1)))} />
            <button className="btn urgente" disabled={busy}>{busy ? 'Buscando…' : 'Ver quartos livres'}</button>
          </form>
          {erro && <p className="erro" role="alert">{erro}</p>}
        </section>
      </div>

      {resultado && (
        <section id="resultado" aria-labelledby="h-res" className="secao container">
          <Cabecalho eyebrow="Disponibilidade" titulo="Quartos livres no seu período" id="h-res" />
          <div aria-live="polite">
            {resultado.length === 0 && <p className="aviso">Nenhum quarto livre nesse período para {n} {n === 1 ? 'pessoa' : 'pessoas'}. Tente outras datas.</p>}
          </div>
          <div className="grade-quartos">
            {resultado.map((q) => <QuartoCard key={q.id} quarto={q} noites={noites} onReservar={reservar} />)}
          </div>
        </section>
      )}

      <section id="sobre" className="secao container" aria-labelledby="h-sobre">
        <Reveal className="sobre-grade">
          <div className="sobre-imagens">
            <img src="/img/area-jardim.svg" alt="Jardim do hostel com rede entre duas árvores" loading="lazy" />
            <img className="sobre-menor" src="/img/area-varanda.svg" alt="Varanda ao pôr do sol com cadeiras e mesinha" loading="lazy" />
          </div>
          <div>
            <p className="eyebrow">Sobre nós</p>
            <h2 id="h-sobre">Uma casa de família que virou hostel.</h2>
            <p className="lead">A Rusticidade nasceu do desejo de receber bem. Cada detalhe, do café coado na hora às plantas da varanda, é cuidado por nós.</p>
            <p>Aqui você encontra quartos simples e confortáveis, áreas para conversar e conhecer outros viajantes, e a tranquilidade de quem sabe que está bem acolhido.</p>
            <ul className="comodidades">
              {config.comodidades.map((c) => <li key={c}><Icone nome="check" tamanho={16} /> {c}</li>)}
            </ul>
          </div>
        </Reveal>
      </section>

      <section className="secao faixa-clara" aria-labelledby="h-dif">
        <div className="container">
          <Cabecalho eyebrow="Por que a Rusticidade" titulo="Pequenos cuidados que fazem diferença" id="h-dif" />
          <div className="diferenciais">
            {DIFERENCIAIS.map((d, i) => (
              <Reveal key={d.titulo} atraso={i * 70} className="diferencial">
                <span className="circulo"><Icone nome={d.icone} tamanho={26} /></span>
                <h3>{d.titulo}</h3>
                <p>{d.texto}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="experiencias" className="secao container" aria-labelledby="h-exp">
        <Cabecalho eyebrow="Experiências" titulo="Descubra a Rusticidade" id="h-exp" texto="Conheça os espaços e o que há por perto." />
        <Tabs abas={abasExperiencias} rotulo="Experiências" />
      </section>

      <section className="secao container" aria-labelledby="h-dest">
        <Cabecalho eyebrow="Hospedagem" titulo="Nossos quartos" id="h-dest" texto="Do coletivo à suíte para a família toda." />
        <div className="grade-quartos">
          {quartos.slice(0, 4).map((q) => <QuartoCard key={q.id} quarto={q} noites={0} />)}
        </div>
        <p className="centro-botao"><Link to="/quartos" className="btn secundario">Ver todos os quartos <Icone nome="seta" tamanho={16} /></Link></p>
      </section>

      <section className="faixa-numeros" aria-label="O hostel em números">
        <div className="container numeros">
          {[[String(quartos.length), 'quartos acolhedores'], ['4,9', 'nota média dos hóspedes'], ['100%', 'administrado pela família'], ['7h', 'café da manhã todo dia']].map(([v, t]) => (
            <Reveal key={t} className="numero"><strong>{v}</strong><span>{t}</span></Reveal>
          ))}
        </div>
      </section>

      <section className="secao container" aria-labelledby="h-dep">
        <Cabecalho eyebrow="Depoimentos" titulo="Quem passou por aqui" id="h-dep" texto="Textos de exemplo, para você ter uma ideia do layout." />
        <div className="depoimentos">
          {DEPOIMENTOS.map((d, i) => (
            <Reveal key={d.nome} atraso={i * 90}>
              <figure className="depoimento">
                <p className="estrelas" role="img" aria-label={`Nota ${d.nota} de 5`}>{'★'.repeat(d.nota)}</p>
                <blockquote>“{d.texto}”</blockquote>
                <figcaption><strong>{d.nome}</strong> · {d.origem}</figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="secao container estreito-lg" aria-labelledby="h-faq">
        <Cabecalho eyebrow="Dúvidas" titulo="Perguntas frequentes" id="h-faq" />
        <div className="faq">
          {FAQ.map((f) => (
            <details key={f.p}>
              <summary>{f.p}<Icone nome="chevron" tamanho={20} /></summary>
              <p>{f.r}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="container cta-final">
        <div className="cta">
          <div>
            <h2>Pronto para descansar?</h2>
            <p>Escolha as datas e reserve em poucos minutos, com Pix, cartão ou boleto.</p>
          </div>
          <a className="btn urgente grande-btn" href="#busca">Reservar agora</a>
        </div>
      </section>
    </>
  )
}
