import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/Auth.jsx'
import { useSite } from '../context/Site.jsx'
import { useAcessibilidade } from '../context/Acessibilidade.jsx'
import { configurado } from '../lib/supabase'
import { soDigitos } from '../lib/util'
import Logo from './Logo.jsx'
import Icone from './Icone.jsx'

function BarraAcessibilidade() {
  const [aberta, setAberta] = useState(false)
  const a = useAcessibilidade()
  const temas = [['padrao', 'Padrão'], ['escuro', 'Escuro suave'], ['contraste', 'Alto contraste']]
  return (
    <div className="acess no-print">
      <button type="button" className="acess-botao" aria-expanded={aberta} aria-controls="painel-acess" onClick={() => setAberta((v) => !v)}>
        <span aria-hidden="true">Aa</span> Acessibilidade
      </button>
      {aberta && (
        <div id="painel-acess" className="acess-painel" role="group" aria-label="Opções de acessibilidade">
          <p className="acess-titulo">Tamanho do texto</p>
          <div className="acess-linha">
            <button type="button" onClick={a.diminuir} disabled={a.minimo} aria-label="Diminuir texto">A−</button>
            <button type="button" onClick={a.restaurar} aria-label="Restaurar tamanho do texto">A</button>
            <button type="button" onClick={a.aumentar} disabled={a.maximo} aria-label="Aumentar texto">A+</button>
          </div>
          <p className="acess-titulo">Tema</p>
          <div className="acess-linha acess-temas">
            {temas.map(([id, nome]) => (
              <button key={id} type="button" aria-pressed={a.tema === id} onClick={() => a.setTema(id)}>
                {a.tema === id ? '✓ ' : ''}{nome}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

const numeroWhats = (n) => {
  const d = soDigitos(n)
  if (d.length < 10) return ''
  return d.length <= 11 ? `55${d}` : d
}

function WhatsApp({ numero }) {
  const n = numeroWhats(numero)
  if (!n) return null
  return (
    <a className="whats no-print" href={`https://wa.me/${n}`} target="_blank" rel="noopener noreferrer"
      aria-label="Falar com o hostel pelo WhatsApp (abre em nova aba)">
      <span aria-hidden="true">💬</span> WhatsApp
    </a>
  )
}

function Navbar() {
  const { sessao, admin, adminPendente, sair } = useAuth()
  const { config, quartos } = useSite()
  const nav = useNavigate()
  const local = useLocation()
  const [menu, setMenu] = useState(false)
  const [sub, setSub] = useState(false)
  const subRef = useRef(null)

  useEffect(() => { setMenu(false); setSub(false) }, [local.pathname, local.hash])
  useEffect(() => {
    const fora = (e) => { if (subRef.current && !subRef.current.contains(e.target)) setSub(false) }
    const esc = (e) => { if (e.key === 'Escape') { setSub(false); setMenu(false) } }
    document.addEventListener('mousedown', fora)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', fora); document.removeEventListener('keydown', esc) }
  }, [])

  return (
    <header className="topo no-print">
      <div className="faixa-topo">
        <div className="container faixa-linha">
          <span><Icone nome="clock" tamanho={14} /> Check-in 14h · Check-out 11h</span>
          <span className="faixa-dir"><Icone nome="leaf" tamanho={14} /> Hospedagem de família</span>
        </div>
      </div>
      <div className="container topo-linha">
        <Link to="/" className="marca" aria-label={`${config.nome_hostel} - início`}>
          <Logo tamanho={42} />
          <span>{config.nome_hostel}</span>
        </Link>
        <button type="button" className="hamburguer" aria-expanded={menu} aria-controls="menu-principal"
          aria-label={menu ? 'Fechar menu' : 'Abrir menu'} onClick={() => setMenu((v) => !v)}>
          <Icone nome={menu ? 'x' : 'menu'} tamanho={26} />
        </button>
        <nav id="menu-principal" aria-label="Principal" className={`menu ${menu ? 'aberto' : ''}`}>
          <NavLink to="/" end>Início</NavLink>
          <div className="item-sub" ref={subRef}>
            <button type="button" className="sub-botao" aria-expanded={sub} aria-haspopup="true" onClick={() => setSub((v) => !v)}>
              Quartos <Icone nome="chevron" tamanho={16} />
            </button>
            {sub && (
              <ul className="sub-lista">
                <li><Link to="/quartos"><strong>Todos os quartos</strong></Link></li>
                {quartos.map((q) => <li key={q.id}><Link to={`/quartos/${q.id}`}>{q.nome}</Link></li>)}
              </ul>
            )}
          </div>
          <Link to="/#experiencias">Experiências</Link>
          <Link to="/#sobre">Sobre</Link>
          <Link to="/#contato">Contato</Link>
          <span className="menu-sep" aria-hidden="true" />
          {sessao && <NavLink to="/minhas-reservas">Minhas reservas</NavLink>}
          {admin && <NavLink to="/admin">Painel</NavLink>}
          {!admin && adminPendente && <NavLink to="/admin/entrar">Painel</NavLink>}
          {sessao ? (
            <button type="button" className="link" onClick={async () => { await sair(); nav('/') }}>Sair</button>
          ) : (
            <NavLink to="/entrar">Entrar</NavLink>
          )}
          <Link to="/quartos" className="btn pequeno">Reservar</Link>
        </nav>
      </div>
    </header>
  )
}

function Rodape({ config, quartos }) {
  const whats = numeroWhats(config.whatsapp)
  return (
    <footer className="rodape no-print">
      <div className="container rodape-grade">
        <div>
          <Link to="/" className="marca marca-clara"><Logo tamanho={44} /><span>{config.nome_hostel}</span></Link>
          <p className="rodape-texto">Um cantinho verde e acolhedor, administrado pela nossa família. Venha descansar como se estivesse em casa.</p>
        </div>
        <div>
          <h2 className="rodape-titulo">Quartos</h2>
          <ul className="rodape-lista">
            {quartos.slice(0, 5).map((q) => <li key={q.id}><Link to={`/quartos/${q.id}`}>{q.nome}</Link></li>)}
            <li><Link to="/quartos">Ver todos</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="rodape-titulo">Informações</h2>
          <ul className="rodape-lista">
            <li><Link to="/termos">Termos de Uso</Link></li>
            <li><Link to="/privacidade">Política de Privacidade</Link></li>
            <li><Link to="/minhas-reservas">Minhas reservas</Link></li>
            <li><Link to="/admin/entrar">Área da família</Link></li>
          </ul>
        </div>
        <div id="contato">
          <h2 className="rodape-titulo">Contato</h2>
          <ul className="rodape-lista com-icone">
            <li><Icone nome="map" tamanho={18} /> Rua das Flores, 123 · Centro (endereço provisório)</li>
            <li><Icone nome="phone" tamanho={18} /> {whats ? <a href={`https://wa.me/${whats}`} target="_blank" rel="noopener noreferrer">WhatsApp do hostel</a> : '(00) 00000-0000'}</li>
            <li><Icone nome="mail" tamanho={18} /> contato@exemplo.com.br</li>
            <li><Icone nome="clock" tamanho={18} /> Recepção das 8h às 21h</li>
          </ul>
        </div>
      </div>
      <div className="rodape-base">
        <div className="container rodape-base-linha">
          <span>© {new Date().getFullYear()} {config.nome_hostel}. Todos os direitos reservados.</span>
          <span><Link to="/termos">Termos</Link> · <Link to="/privacidade">Privacidade</Link></span>
        </div>
      </div>
    </footer>
  )
}

export default function Layout() {
  const { config, quartos, demo } = useSite()
  const local = useLocation()

  // Rola até a âncora (#sobre...) ou volta ao topo ao trocar de página
  useEffect(() => {
    if (local.hash) {
      const t = setTimeout(() => document.getElementById(local.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 80)
      return () => clearTimeout(t)
    }
    window.scrollTo(0, 0)
  }, [local.pathname, local.hash])

  return (
    <>
      <a className="pular" href="#principal">Pular para o conteúdo</a>
      {!configurado && (
        <div className="aviso-config" role="alert">
          Falta configurar o Supabase: defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY (veja o README).
        </div>
      )}
      <Navbar />
      {demo && configurado && (
        <div className="aviso-demo no-print" role="note">
          Conteúdo de demonstração: cadastre seus quartos no painel ou rode o arquivo seed-demo.sql no Supabase.
        </div>
      )}
      <main id="principal" tabIndex={-1}>
        <Outlet />
      </main>
      <Rodape config={config} quartos={quartos} />
      <BarraAcessibilidade />
      <WhatsApp numero={config.whatsapp} />
    </>
  )
}
