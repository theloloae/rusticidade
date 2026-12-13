import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/Auth.jsx'
import { useSite } from '../context/Site.jsx'
import { useAcessibilidade } from '../context/Acessibilidade.jsx'
import { configurado } from '../lib/supabase'
import { soDigitos } from '../lib/util'
import Logo from './Logo.jsx'

function BarraAcessibilidade() {
  const [aberta, setAberta] = useState(false)
  const a = useAcessibilidade()
  const temas = [
    ['padrao', 'Padrão'],
    ['escuro', 'Escuro suave'],
    ['contraste', 'Alto contraste'],
  ]
  return (
    <div className="acess no-print">
      <button
        type="button" className="acess-botao" aria-expanded={aberta} aria-controls="painel-acess"
        onClick={() => setAberta((v) => !v)}
      >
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

function WhatsApp({ numero }) {
  const d = soDigitos(numero)
  if (d.length < 10) return null
  const completo = d.length <= 11 ? `55${d}` : d
  return (
    <a
      className="whats no-print" href={`https://wa.me/${completo}`} target="_blank" rel="noopener noreferrer"
      aria-label="Falar com o hostel pelo WhatsApp (abre em nova aba)"
    >
      <span aria-hidden="true">💬</span> WhatsApp
    </a>
  )
}

export default function Layout() {
  const { sessao, admin, sair } = useAuth()
  const { config } = useSite()
  const nav = useNavigate()

  return (
    <>
      <a className="pular" href="#principal">Pular para o conteúdo</a>
      {!configurado && (
        <div className="aviso-config" role="alert">
          Falta configurar o Supabase: defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY (veja o README).
        </div>
      )}
      <header className="topo no-print">
        <div className="container topo-linha">
          <Link to="/" className="marca" aria-label={`${config.nome_hostel} - início`}>
            <Logo tamanho={40} />
            <span>{config.nome_hostel}</span>
          </Link>
          <nav aria-label="Principal" className="menu">
            <NavLink to="/" end>Início</NavLink>
            {sessao && <NavLink to="/minhas-reservas">Minhas reservas</NavLink>}
            {admin && <NavLink to="/admin">Painel</NavLink>}
            {sessao ? (
              <button type="button" className="link" onClick={async () => { await sair(); nav('/') }}>Sair</button>
            ) : (
              <NavLink to="/entrar">Entrar</NavLink>
            )}
          </nav>
        </div>
      </header>

      <main id="principal" tabIndex={-1}>
        <Outlet />
      </main>

      <footer className="rodape no-print">
        <div className="container">
          <p>{config.nome_hostel} · hospedagem de família</p>
          {!sessao && <Link to="/admin/entrar">Área da família</Link>}
        </div>
      </footer>

      <BarraAcessibilidade />
      <WhatsApp numero={config.whatsapp} />
    </>
  )
}
