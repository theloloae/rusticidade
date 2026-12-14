import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/Auth.jsx'
import { CampoSenha } from '../components/Campo.jsx'

// Aberta pelo link do e-mail de recuperação: o Supabase já entra na conta de forma temporária.
export default function RedefinirSenha() {
  const { sessao, carregando } = useAuth()
  const [s1, setS1] = useState('')
  const [s2, setS2] = useState('')
  const [erro, setErro] = useState('')
  const [ok, setOk] = useState(false)
  const [busy, setBusy] = useState(false)
  const [espera, setEspera] = useState(true) // dá tempo da sessão do link carregar
  useEffect(() => { const t = setTimeout(() => setEspera(false), 1800); return () => clearTimeout(t) }, [])

  async function enviar(e) {
    e.preventDefault()
    setErro('')
    if (s1.length < 6) return setErro('A senha precisa ter pelo menos 6 caracteres.')
    if (s1 !== s2) return setErro('As senhas não são iguais.')
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password: s1 })
    setBusy(false)
    if (error) return setErro('Não foi possível trocar a senha. Peça um novo link e tente de novo.')
    setOk(true)
  }

  if (carregando || (!sessao && espera && !ok)) return <p className="centro" role="status">Carregando…</p>
  return (
    <div className="container estreito secao">
      <h1>Criar nova senha</h1>
      {ok ? (
        <>
          <p className="ok-msg" role="status">Senha alterada com sucesso!</p>
          <Link className="btn" to="/">Ir para o início</Link>
        </>
      ) : !sessao ? (
        <>
          <p className="aviso">Este link expirou ou já foi usado. Peça um novo na tela de login, em “Esqueci minha senha”.</p>
          <Link className="btn" to="/entrar">Voltar ao login</Link>
        </>
      ) : (
        <form className="form" onSubmit={enviar} noValidate>
          <CampoSenha label="Nova senha" id="n-s1" autoComplete="new-password" value={s1} onChange={(e) => setS1(e.target.value)} />
          <CampoSenha label="Repita a nova senha" id="n-s2" autoComplete="new-password" value={s2} onChange={(e) => setS2(e.target.value)} />
          {erro && <p className="erro" role="alert">{erro}</p>}
          <button className="btn grande" disabled={busy}>{busy ? 'Salvando…' : 'Salvar nova senha'}</button>
        </form>
      )}
    </div>
  )
}
