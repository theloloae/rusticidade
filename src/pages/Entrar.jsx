import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/Auth.jsx'
import { cpfValido, mascaraCPF, mascaraTel, soDigitos } from '../lib/util'
import Campo from '../components/Campo.jsx'

export default function Entrar() {
  const [modo, setModo] = useState('entrar')
  const [f, setF] = useState({ nome: '', email: '', whatsapp: '', cpf: '', senha: '' })
  const [erro, setErro] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const { sessao } = useAuth()
  const nav = useNavigate()
  const destino = useLocation().state?.de || '/'

  // Assim que a sessão existir, volta para onde a pessoa estava (ex.: o fechamento da reserva)
  useEffect(() => { if (sessao) nav(destino, { replace: true }) }, [sessao, destino, nav])

  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))

  async function enviar(e) {
    e.preventDefault()
    setErro(''); setMsg('')
    if (modo === 'cadastro') {
      if (f.nome.trim().split(/\s+/).length < 2) return setErro('Informe seu nome completo.')
      if (!cpfValido(f.cpf)) return setErro('CPF inválido.')
      if (soDigitos(f.whatsapp).length < 10) return setErro('Informe o WhatsApp com DDD.')
      if (f.senha.length < 6) return setErro('A senha precisa ter pelo menos 6 caracteres.')
    }
    setBusy(true)
    try {
      if (modo === 'entrar') {
        const { error } = await supabase.auth.signInWithPassword({ email: f.email.trim(), password: f.senha })
        if (error) throw new Error('E-mail ou senha incorretos.')
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: f.email.trim(),
          password: f.senha,
          options: { data: { nome_completo: f.nome.trim(), whatsapp: soDigitos(f.whatsapp), cpf: soDigitos(f.cpf) } },
        })
        if (error) throw new Error('Não foi possível criar a conta. Verifique se o e-mail ou o CPF já estão cadastrados.')
        if (!data.session) setMsg('Conta criada! Enviamos um link para o seu e-mail: confirme e depois entre.')
      }
    } catch (err) {
      setErro(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="container estreito secao">
      <h1>{modo === 'entrar' ? 'Entrar' : 'Criar conta'}</h1>
      {destino.startsWith('/reservar') && (
        <p className="aviso">Falta pouco: entre ou crie sua conta para fechar a reserva. Seu quarto e suas datas continuam salvos.</p>
      )}
      <form onSubmit={enviar} className="form" noValidate>
        {modo === 'cadastro' && (
          <>
            <Campo label="Nome completo" id="e-nome" autoComplete="name" value={f.nome} onChange={set('nome')} required />
            <Campo label="CPF" id="e-cpf" inputMode="numeric" autoComplete="off" value={f.cpf}
              onChange={(e) => setF((x) => ({ ...x, cpf: mascaraCPF(e.target.value) }))} required />
            <Campo label="WhatsApp" id="e-whats" type="tel" autoComplete="tel" value={f.whatsapp}
              onChange={(e) => setF((x) => ({ ...x, whatsapp: mascaraTel(e.target.value) }))} required />
          </>
        )}
        <Campo label="E-mail" id="e-email" type="email" autoComplete="email" value={f.email} onChange={set('email')} required />
        <Campo label="Senha" id="e-senha" type="password" autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'}
          value={f.senha} onChange={set('senha')} required ajuda={modo === 'cadastro' ? 'Mínimo de 6 caracteres.' : undefined} />
        {erro && <p className="erro" role="alert">{erro}</p>}
        {msg && <p className="ok-msg" role="status">{msg}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Aguarde…' : modo === 'entrar' ? 'Entrar' : 'Criar conta'}</button>
      </form>
      <p>
        {modo === 'entrar' ? 'Ainda não tem conta? ' : 'Já tem conta? '}
        <button type="button" className="link" onClick={() => { setModo(modo === 'entrar' ? 'cadastro' : 'entrar'); setErro(''); setMsg('') }}>
          {modo === 'entrar' ? 'Criar conta' : 'Entrar'}
        </button>
      </p>
    </div>
  )
}
