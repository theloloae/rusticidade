import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/Auth.jsx'
import { mensagemErro } from '../../lib/util'
import Campo, { CampoSenha } from '../../components/Campo.jsx'
import Icone from '../../components/Icone.jsx'

// Acesso da família em duas etapas:
//  1) e-mail e senha (conta comum no Supabase)
//  2) código de acesso, conferido dentro do banco (função ativar_admin)
// Só e-mails autorizados pelo banco conseguem passar da etapa 2.
export default function AdminEntrar() {
  const { sessao, admin, adminPendente, carregando, recarregar, sair } = useAuth()
  const [modo, setModo] = useState('entrar')
  const [f, setF] = useState({ nome: '', email: '', senha: '' })
  const [codigo, setCodigo] = useState('')
  const [erro, setErro] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const nav = useNavigate()
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))

  useEffect(() => { if (admin) nav('/admin', { replace: true }) }, [admin, nav])

  async function entrar(e) {
    e.preventDefault()
    setErro(''); setMsg('')
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setErro('Informe um e-mail válido.')
    if (!f.senha) return setErro('Informe a senha.')
    if (modo === 'cadastro') {
      if (f.nome.trim().split(/\s+/).length < 2) return setErro('Informe o nome completo.')
      if (f.senha.length < 6) return setErro('A senha precisa ter pelo menos 6 caracteres.')
    }
    setBusy(true)
    try {
      if (modo === 'cadastro') {
        const { data, error } = await supabase.auth.signUp({
          email: f.email.trim().toLowerCase(), password: f.senha,
          options: { emailRedirectTo: `${window.location.origin}/admin/entrar`, data: { nome_completo: f.nome.trim() } },
        })
        if (error) throw new Error('Não foi possível criar a conta. Se ela já existe, use "Entrar".')
        if (!data.session) return setMsg('Conta criada! Confirme pelo link enviado ao seu e-mail e depois volte aqui para entrar.')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: f.email.trim().toLowerCase(), password: f.senha })
        if (error) {
          if (/not confirmed/i.test(error.message)) throw new Error('Seu e-mail ainda não foi confirmado. Abra o e-mail enviado pelo Supabase (veja o spam) e clique no link.')
          throw new Error('E-mail ou senha incorretos.')
        }
      }
      await recarregar()
    } catch (err) {
      setErro(mensagemErro(err))
    } finally {
      setBusy(false)
    }
  }

  async function confirmarCodigo(e) {
    e.preventDefault()
    setErro('')
    if (!codigo) return setErro('Digite o código de acesso.')
    setBusy(true)
    const { data, error } = await supabase.rpc('ativar_admin', { p_codigo: codigo })
    if (error) { setBusy(false); return setErro(mensagemErro(error)) }
    if (!data) { setBusy(false); return setErro('Código incorreto.') }
    await recarregar()
    setBusy(false)
    nav('/admin', { replace: true })
  }

  if (carregando) return <p className="centro" role="status">Carregando…</p>

  // Etapa 2: já entrou com e-mail e senha, falta o código
  if (sessao && adminPendente) {
    return (
      <div className="container estreito secao">
        <p className="eyebrow">Etapa 2 de 2</p>
        <h1>Código de acesso</h1>
        <p>Digite o código da família para abrir o painel. Ele vale por 12 horas neste dispositivo.</p>
        <form className="form" onSubmit={confirmarCodigo} noValidate>
          <CampoSenha label="Código" id="a-cod" autoComplete="off" inputMode="numeric" value={codigo} onChange={(e) => setCodigo(e.target.value)} />
          {erro && <p className="erro" role="alert">{erro}</p>}
          <button className="btn grande" disabled={busy}><Icone nome="key" tamanho={18} /> {busy ? 'Verificando…' : 'Abrir painel'}</button>
        </form>
        <p className="nota"><button type="button" className="link" onClick={sair}>Sair e usar outra conta</button></p>
      </div>
    )
  }

  // Entrou, mas o e-mail não é de administrador
  if (sessao) {
    return (
      <div className="container estreito secao">
        <h1>Sem permissão</h1>
        <p className="aviso">Esta conta não está autorizada como administradora. Peça a alguém da família para adicionar seu e-mail em “Contas” no painel.</p>
        <div className="acoes">
          <button type="button" className="btn" onClick={sair}>Sair</button>
          <Link className="btn secundario" to="/">Voltar ao site</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="container estreito secao">
      <p className="eyebrow">Etapa 1 de 2</p>
      <h1>Área da família</h1>
      <p>Acesso exclusivo para quem administra o hostel.</p>
      <form className="form" onSubmit={entrar} noValidate>
        {modo === 'cadastro' && <Campo label="Nome completo" id="a-nome" autoComplete="name" value={f.nome} onChange={set('nome')} />}
        <Campo label="E-mail" id="a-email" type="email" autoComplete="email" value={f.email} onChange={set('email')} />
        <CampoSenha label="Senha" id="a-senha" autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'} value={f.senha} onChange={set('senha')} />
        {erro && <p className="erro" role="alert">{erro}</p>}
        {msg && <p className="ok-msg" role="status">{msg}</p>}
        <button className="btn grande" disabled={busy}>{busy ? 'Aguarde…' : modo === 'entrar' ? 'Continuar' : 'Criar conta'}</button>
      </form>
      <p>
        {modo === 'entrar' ? 'Primeiro acesso? ' : 'Já tem conta? '}
        <button type="button" className="link" onClick={() => { setModo(modo === 'entrar' ? 'cadastro' : 'entrar'); setErro(''); setMsg('') }}>
          {modo === 'entrar' ? 'Criar conta' : 'Entrar'}
        </button>
      </p>
      <p className="nota">Criar conta não dá acesso ao painel: o e-mail precisa estar autorizado e o código de acesso é pedido em seguida.</p>
    </div>
  )
}
