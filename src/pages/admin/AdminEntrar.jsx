import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/Auth.jsx'
import { cpfValido, mascaraCPF, mascaraTel, soDigitos, mensagemErro } from '../../lib/util'
import Campo from '../../components/Campo.jsx'

// Entrar ou criar conta de administrador: exige e-mail/senha + CPF + código secreto da família.
// A validação do CPF e do código acontece dentro do banco (função ativar_admin).
export default function AdminEntrar() {
  const [modo, setModo] = useState('entrar')
  const [f, setF] = useState({ nome: '', whatsapp: '', email: '', senha: '', cpf: '', codigo: '' })
  const [erro, setErro] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const { recarregar } = useAuth()
  const nav = useNavigate()
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))

  async function enviar(e) {
    e.preventDefault()
    setErro(''); setMsg('')
    if (!cpfValido(f.cpf)) return setErro('CPF inválido.')
    if (!f.codigo) return setErro('Informe o código de autorização.')
    if (modo === 'cadastro') {
      if (f.nome.trim().split(/\s+/).length < 2) return setErro('Informe o nome completo.')
      if (soDigitos(f.whatsapp).length < 10) return setErro('Informe o WhatsApp com DDD.')
      if (f.senha.length < 6) return setErro('A senha precisa ter pelo menos 6 caracteres.')
    }
    setBusy(true)
    try {
      if (modo === 'cadastro') {
        const { data, error } = await supabase.auth.signUp({
          email: f.email.trim(), password: f.senha,
          options: { data: { nome_completo: f.nome.trim(), whatsapp: soDigitos(f.whatsapp), cpf: soDigitos(f.cpf) } },
        })
        if (error) throw new Error('Não foi possível criar a conta. Verifique se o e-mail ou o CPF já estão cadastrados.')
        if (!data.session) {
          setMsg('Conta criada! Confirme o e-mail e depois volte aqui, em "Entrar", com seu CPF e o código.')
          return
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: f.email.trim(), password: f.senha })
        if (error) throw new Error('E-mail ou senha incorretos.')
      }
      const { data: ok, error } = await supabase.rpc('ativar_admin', { p_cpf: soDigitos(f.cpf), p_codigo: f.codigo })
      if (error) throw error
      if (!ok) {
        await supabase.auth.signOut()
        throw new Error('CPF ou código não autorizados.')
      }
      await recarregar()
      nav('/admin', { replace: true })
    } catch (err) {
      setErro(mensagemErro(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="container estreito secao">
      <h1>Área da família</h1>
      <p>Acesso exclusivo para quem administra o hostel.</p>
      <form className="form" onSubmit={enviar} noValidate>
        {modo === 'cadastro' && (
          <>
            <Campo label="Nome completo" id="a-nome" autoComplete="name" value={f.nome} onChange={set('nome')} />
            <Campo label="WhatsApp" id="a-whats" type="tel" autoComplete="tel" value={f.whatsapp}
              onChange={(e) => setF((x) => ({ ...x, whatsapp: mascaraTel(e.target.value) }))} />
          </>
        )}
        <Campo label="E-mail" id="a-email" type="email" autoComplete="email" value={f.email} onChange={set('email')} />
        <Campo label="Senha" id="a-senha" type="password" autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'}
          value={f.senha} onChange={set('senha')} />
        <Campo label="CPF autorizado" id="a-cpf" inputMode="numeric" autoComplete="off" value={f.cpf}
          onChange={(e) => setF((x) => ({ ...x, cpf: mascaraCPF(e.target.value) }))} />
        <Campo label="Código de autorização" id="a-cod" type="password" autoComplete="off" value={f.codigo} onChange={set('codigo')} />
        {erro && <p className="erro" role="alert">{erro}</p>}
        {msg && <p className="ok-msg" role="status">{msg}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Verificando…' : modo === 'entrar' ? 'Entrar no painel' : 'Criar conta de administrador'}</button>
      </form>
      <p>
        {modo === 'entrar' ? 'Primeiro acesso? ' : 'Já tem conta? '}
        <button type="button" className="link" onClick={() => { setModo(modo === 'entrar' ? 'cadastro' : 'entrar'); setErro(''); setMsg('') }}>
          {modo === 'entrar' ? 'Criar conta de administrador' : 'Entrar'}
        </button>
      </p>
    </div>
  )
}
