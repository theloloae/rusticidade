import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }) {
  const [sessao, setSessao] = useState(null)
  const [perfil, setPerfil] = useState(null)
  const [admin, setAdmin] = useState(false)               // administrador com o código já confirmado neste login
  const [adminPendente, setAdminPendente] = useState(false) // e-mail autorizado, mas ainda falta digitar o código
  const [carregando, setCarregando] = useState(true)

  const carregarPerfil = useCallback(async (uid) => {
    if (!uid) {
      setPerfil(null); setAdmin(false); setAdminPendente(false)
      return
    }
    const [p, a, aut] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', uid).maybeSingle(),
      supabase.rpc('eh_admin'),
      supabase.rpc('admin_autorizado'),
    ])
    setPerfil(p.data)
    setAdmin(a.data === true)
    setAdminPendente(aut.data === true && a.data !== true)
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSessao(data.session))
    const { data } = supabase.auth.onAuthStateChange((_evento, s) => setSessao(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = sessao?.user?.id
  useEffect(() => {
    let vivo = true
    setCarregando(true)
    carregarPerfil(userId).finally(() => { if (vivo) setCarregando(false) })
    return () => { vivo = false }
  }, [userId, carregarPerfil])

  // Lê a sessão atual e espera o perfil atualizar (usado depois de confirmar o código)
  const recarregar = useCallback(async () => {
    const { data } = await supabase.auth.getSession()
    await carregarPerfil(data.session?.user?.id)
  }, [carregarPerfil])

  const sair = useCallback(() => supabase.auth.signOut(), [])

  return (
    <Ctx.Provider value={{ sessao, perfil, admin, adminPendente, carregando, recarregar, sair }}>
      {children}
    </Ctx.Provider>
  )
}
