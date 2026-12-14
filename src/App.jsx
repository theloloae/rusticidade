import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './context/Auth.jsx'
import Layout from './components/Layout.jsx'
import Home from './pages/Home.jsx'
import Quartos from './pages/Quartos.jsx'
import QuartoDetalhe from './pages/QuartoDetalhe.jsx'
import Entrar from './pages/Entrar.jsx'
import RedefinirSenha from './pages/RedefinirSenha.jsx'
import Checkout from './pages/Checkout.jsx'
import MinhasReservas from './pages/MinhasReservas.jsx'
import Termos from './pages/Termos.jsx'
import Privacidade from './pages/Privacidade.jsx'
import AdminEntrar from './pages/admin/AdminEntrar.jsx'
import AdminLayout from './pages/admin/AdminLayout.jsx'
import AdminResumo from './pages/admin/AdminResumo.jsx'
import AdminCalendario from './pages/admin/AdminCalendario.jsx'
import AdminReservas from './pages/admin/AdminReservas.jsx'
import AdminQuartos from './pages/admin/AdminQuartos.jsx'
import AdminSite from './pages/admin/AdminSite.jsx'
import AdminContas from './pages/admin/AdminContas.jsx'

// Exige login só nas telas que precisam (fechar o aluguel, ver as próprias reservas).
// A URL já guarda quarto, datas e hóspedes: depois de entrar, a pessoa volta exatamente para a reserva.
function RequerLogin({ children }) {
  const { sessao, carregando } = useAuth()
  const local = useLocation()
  if (carregando) return <p className="centro" role="status">Carregando…</p>
  if (!sessao) return <Navigate to="/entrar" replace state={{ de: local.pathname + local.search }} />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="quartos" element={<Quartos />} />
        <Route path="quartos/:id" element={<QuartoDetalhe />} />
        <Route path="entrar" element={<Entrar />} />
        <Route path="redefinir-senha" element={<RedefinirSenha />} />
        <Route path="reservar" element={<RequerLogin><Checkout /></RequerLogin>} />
        <Route path="minhas-reservas" element={<RequerLogin><MinhasReservas /></RequerLogin>} />
        <Route path="termos" element={<Termos />} />
        <Route path="privacidade" element={<Privacidade />} />

        <Route path="admin/entrar" element={<AdminEntrar />} />
        <Route path="admin" element={<AdminLayout />}>
          <Route index element={<AdminResumo />} />
          <Route path="calendario" element={<AdminCalendario />} />
          <Route path="reservas" element={<AdminReservas />} />
          <Route path="quartos" element={<AdminQuartos />} />
          <Route path="site" element={<AdminSite />} />
          <Route path="contas" element={<AdminContas />} />
        </Route>
        <Route path="*" element={<div className="container estreito secao"><h1>Página não encontrada</h1><p>O endereço que você abriu não existe.</p></div>} />
      </Route>
    </Routes>
  )
}
