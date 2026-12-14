import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/Auth.jsx'
import { cpfValido, mascaraCPF, mascaraTel, soDigitos } from '../lib/util'
import Campo, { CampoSenha } from '../components/Campo.jsx'
import Logo from '../components/Logo.jsx'
import Icone from '../components/Icone.jsx'
import Tabs from '../components/Tabs.jsx'

function Aviso({ erro, msg }) {
  return (
    <>
      {erro && <p className="erro" role="alert">{erro}</p>}
      {msg && <p className="ok-msg" role="status">{msg}</p>}
    </>
  )
}

function FormEntrar({ aoEsquecer }) {
  const [f, setF] = useState({ email: '', senha: '' })
  const [erro, setErro] = useState('')
  const [busy, setBusy] = useState(false)
  async function enviar(e) {
    e.preventDefault()
    setErro('')
    if (!f.email || !f.senha) return setErro('Informe e-mail e senha.')
    setBusy(true)
    const { error } = await supabase.auth.signInWithPassword({ email: f.email.trim(), password: f.senha })
    setBusy(false)
    if (error) setErro(error.message?.toLowerCase().includes('confirm') ? 'Confirme seu e-mail pelo link que enviamos antes de entrar.' : 'E-mail ou senha incorretos.')
  }
  return (
    <form onSubmit={enviar} className="form" noValidate>
      <Campo label="E-mail" id="e-email" type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
      <CampoSenha label="Senha" id="e-senha" autoComplete="current-password" value={f.senha} onChange={(e) => setF({ ...f, senha: e.target.value })} />
      <Aviso erro={erro} />
      <button className="btn grande" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
      <button type="button" className="link" onClick={aoEsquecer}>Esqueci minha senha</button>
    </form>
  )
}

function FormCadastro() {
  const [f, setF] = useState({ nome: '', cpf: '', whatsapp: '', email: '', senha: '', senha2: '', aceito: false })
  const [erro, setErro] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))

  async function enviar(e) {
    e.preventDefault()
    setErro(''); setMsg('')
    if (f.nome.trim().split(/\s+/).length < 2) return setErro('Informe seu nome completo.')
    if (!cpfValido(f.cpf)) return setErro('CPF inválido.')
    if (soDigitos(f.whatsapp).length < 10) return setErro('Informe o WhatsApp com DDD.')
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setErro('E-mail inválido.')
    if (f.senha.length < 6) return setErro('A senha precisa ter pelo menos 6 caracteres.')
    if (f.senha !== f.senha2) return setErro('As senhas não são iguais.')
    if (!f.aceito) return setErro('É preciso aceitar os Termos de Uso e a Política de Privacidade.')
    setBusy(true)
    const { data, error } = await supabase.auth.signUp({
      email: f.email.trim(), password: f.senha,
      options: {
        emailRedirectTo: window.location.origin,
        data: { nome_completo: f.nome.trim(), whatsapp: soDigitos(f.whatsapp), cpf: soDigitos(f.cpf), aceitou_termos_em: new Date().toISOString() },
      },
    })
    setBusy(false)
    if (error) return setErro('Não foi possível criar a conta. Verifique se o e-mail ou o CPF já estão cadastrados.')
    if (!data.session) setMsg('Conta criada! Enviamos um link de confirmação para o seu e-mail. Confirme e depois entre.')
  }

  return (
    <form onSubmit={enviar} className="form" noValidate>
      <Campo label="Nome completo" id="c-nome" autoComplete="name" value={f.nome} onChange={set('nome')} />
      <div className="duas">
        <Campo label="CPF" id="c-cpf" inputMode="numeric" autoComplete="off" value={f.cpf} onChange={(e) => setF((x) => ({ ...x, cpf: mascaraCPF(e.target.value) }))} />
        <Campo label="WhatsApp" id="c-whats" type="tel" autoComplete="tel" value={f.whatsapp} onChange={(e) => setF((x) => ({ ...x, whatsapp: mascaraTel(e.target.value) }))} />
      </div>
      <Campo label="E-mail" id="c-email" type="email" autoComplete="email" value={f.email} onChange={set('email')} />
      <div className="duas">
        <CampoSenha label="Senha" id="c-senha" autoComplete="new-password" value={f.senha} onChange={set('senha')} ajuda="Mínimo de 6 caracteres." />
        <CampoSenha label="Repita a senha" id="c-senha2" autoComplete="new-password" value={f.senha2} onChange={set('senha2')} />
      </div>
      <label className="check termos">
        <input type="checkbox" checked={f.aceito} onChange={(e) => setF((x) => ({ ...x, aceito: e.target.checked }))} />
        <span>Li e aceito os <Link to="/termos" target="_blank">Termos de Uso</Link> e a <Link to="/privacidade" target="_blank">Política de Privacidade</Link>.</span>
      </label>
      <Aviso erro={erro} msg={msg} />
      <button className="btn grande" disabled={busy}>{busy ? 'Criando conta…' : 'Criar conta'}</button>
    </form>
  )
}

function FormRecuperar({ aoVoltar }) {
  const [email, setEmail] = useState('')
  const [erro, setErro] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  async function enviar(e) {
    e.preventDefault()
    setErro(''); setMsg('')
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErro('Informe um e-mail válido.')
    setBusy(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/redefinir-senha` })
    setBusy(false)
    if (error) return setErro('Não foi possível enviar agora. Tente novamente em instantes.')
    setMsg('Se esse e-mail estiver cadastrado, enviamos um link para criar uma nova senha.')
  }
  return (
    <form onSubmit={enviar} className="form" noValidate>
      <h2>Recuperar senha</h2>
      <p>Informe o e-mail da sua conta e enviaremos um link para criar uma nova senha.</p>
      <Campo label="E-mail" id="r-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <Aviso erro={erro} msg={msg} />
      <button className="btn grande" disabled={busy}>{busy ? 'Enviando…' : 'Enviar link'}</button>
      <button type="button" className="link" onClick={aoVoltar}>Voltar ao login</button>
    </form>
  )
}

export default function Entrar() {
  const [aba, setAba] = useState('entrar')
  const [recuperando, setRecuperando] = useState(false)
  const { sessao, adminPendente, carregando } = useAuth()
  const nav = useNavigate()
  const destino = useLocation().state?.de || '/'

  // Depois de entrar, volta para onde a pessoa estava (ex.: o fechamento da reserva).
  // Quem é administrador ainda precisa digitar o código de acesso.
  useEffect(() => {
    if (!sessao || carregando) return
    nav(adminPendente && destino === '/' ? '/admin/entrar' : destino, { replace: true })
  }, [sessao, carregando, adminPendente, destino, nav])

  const abas = [
    { id: 'entrar', rotulo: 'Entrar', icone: 'key', conteudo: <FormEntrar aoEsquecer={() => setRecuperando(true)} /> },
    { id: 'cadastro', rotulo: 'Criar conta', icone: 'users', conteudo: <FormCadastro /> },
  ]

  return (
    <div className="auth">
      <aside className="auth-lateral" aria-hidden="true">
        <img src="/img/hero-3.svg" alt="" />
        <div className="auth-veu" />
        <div className="auth-texto">
          <Logo tamanho={56} />
          <h2>Bem-vindo à Rusticidade</h2>
          <ul>
            <li><Icone nome="check" tamanho={18} /> Reserve em poucos minutos</li>
            <li><Icone nome="check" tamanho={18} /> Pix, cartão ou boleto</li>
            <li><Icone nome="check" tamanho={18} /> Comprovantes sempre à mão</li>
          </ul>
        </div>
      </aside>
      <div className="auth-painel">
        <div className="auth-caixa">
          <h1>{recuperando ? 'Recuperar acesso' : 'Minha conta'}</h1>
          {destino.startsWith('/reservar') && !recuperando && (
            <p className="aviso">Falta pouco: entre ou crie sua conta para fechar a reserva. Seu quarto e suas datas continuam salvos.</p>
          )}
          {recuperando
            ? <FormRecuperar aoVoltar={() => setRecuperando(false)} />
            : <Tabs abas={abas} rotulo="Entrar ou criar conta" valor={aba} aoMudar={setAba} />}
        </div>
      </div>
    </div>
  )
}
