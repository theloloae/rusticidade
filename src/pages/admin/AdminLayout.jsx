import { useEffect } from 'react'
import { NavLink, Navigate, Outlet } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/Auth.jsx'

export default function AdminLayout() {
  const { sessao, admin, carregando, sair } = useAuth()

  // Libera os quartos de pagamentos que venceram
  useEffect(() => { if (admin) supabase.rpc('limpar_pendentes_expiradas') }, [admin])

  if (carregando) return <p className="centro" role="status">Carregando…</p>
  if (!sessao || !admin) return <Navigate to="/admin/entrar" replace />

  return (
    <div className="container secao">
      <div className="painel-topo">
        <div>
          <p className="eyebrow">Área da família</p>
          <h1>Painel do hostel</h1>
        </div>
        <button type="button" className="btn secundario pequeno" onClick={sair}>Sair</button>
      </div>
      <nav className="abas" aria-label="Seções do painel">
        <NavLink to="/admin" end>Resumo</NavLink>
        <NavLink to="/admin/calendario">Calendário</NavLink>
        <NavLink to="/admin/reservas">Hospedagens</NavLink>
        <NavLink to="/admin/quartos">Quartos e preços</NavLink>
        <NavLink to="/admin/site">Site</NavLink>
        <NavLink to="/admin/contas">Contas e código</NavLink>
      </nav>
      <Outlet />
    </div>
  )
}
