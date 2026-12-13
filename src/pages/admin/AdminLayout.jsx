import { useEffect } from 'react'
import { NavLink, Navigate, Outlet } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/Auth.jsx'

export default function AdminLayout() {
  const { sessao, admin, carregando } = useAuth()

  // Libera os quartos de pagamentos que venceram
  useEffect(() => { if (admin) supabase.rpc('limpar_pendentes_expiradas') }, [admin])

  if (carregando) return <p className="centro" role="status">Carregando…</p>
  if (!sessao || !admin) return <Navigate to="/admin/entrar" replace />

  return (
    <div className="container secao">
      <h1>Painel da família</h1>
      <nav className="abas" aria-label="Seções do painel">
        <NavLink to="/admin" end>Calendário</NavLink>
        <NavLink to="/admin/reservas">Reservas</NavLink>
        <NavLink to="/admin/quartos">Quartos</NavLink>
        <NavLink to="/admin/site">Site</NavLink>
      </nav>
      <Outlet />
    </div>
  )
}
