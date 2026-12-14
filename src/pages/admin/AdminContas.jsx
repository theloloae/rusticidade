import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/Auth.jsx'
import { mensagemErro } from '../../lib/util'
import Campo, { CampoSenha } from '../../components/Campo.jsx'
import Tabs from '../../components/Tabs.jsx'

function Aviso({ erro, ok }) {
  return (
    <>
      {erro && <p className="erro" role="alert">{erro}</p>}
      {ok && <p className="ok-msg" role="status">{ok}</p>}
    </>
  )
}

function Administradores({ meuEmail }) {
  const [lista, setLista] = useState([])
  const [email, setEmail] = useState('')
  const [nome, setNome] = useState('')
  const [erro, setErro] = useState('')
  const [ok, setOk] = useState('')

  const carregar = useCallback(async () => {
    const { data, error } = await supabase.from('admin_autorizacoes').select('*').order('criado_em')
    if (error) setErro(mensagemErro(error))
    setLista(data ?? [])
  }, [])
  useEffect(() => { carregar() }, [carregar])

  async function adicionar(e) {
    e.preventDefault()
    setErro(''); setOk('')
    const em = email.trim().toLowerCase()
    if (!/^\S+@\S+\.\S+$/.test(em)) return setErro('Informe um e-mail válido.')
    const { error } = await supabase.from('admin_autorizacoes').insert({ email: em, nome: nome.trim() || null })
    if (error) return setErro(error.code === '23505' ? 'Este e-mail já está na lista.' : mensagemErro(error))
    setOk(`${em} autorizado. A pessoa deve criar a conta em “Área da família” com esse e-mail e usar o código de acesso.`)
    setEmail(''); setNome('')
    carregar()
  }

  async function ativar(a, ativo) {
    setErro(''); setOk('')
    const { error } = await supabase.from('admin_autorizacoes').update({ ativo }).eq('id', a.id)
    if (error) return setErro(mensagemErro(error))
    carregar()
  }

  async function remover(a) {
    if (!window.confirm(`Remover o acesso de ${a.email}?`)) return
    setErro(''); setOk('')
    const { error } = await supabase.from('admin_autorizacoes').delete().eq('id', a.id)
    if (error) return setErro(mensagemErro(error))
    carregar()
  }

  return (
    <>
      <Aviso erro={erro} ok={ok} />
      <div className="tabela-rolagem">
        <table>
          <thead><tr><th>E-mail</th><th>Nome</th><th>Situação</th><th>Ações</th></tr></thead>
          <tbody>
            {lista.map((a) => {
              const eu = a.email.toLowerCase() === meuEmail
              return (
                <tr key={a.id}>
                  <td>{a.email} {eu && <span className="badge ok">Você</span>}</td>
                  <td>{a.nome ?? '—'}</td>
                  <td>{a.ativo ? <span className="badge ok">✓ Ativo</span> : <span className="badge cancel">✕ Desativado</span>}</td>
                  <td>
                    {eu ? <small>Não é possível alterar a própria conta.</small> : (
                      <div className="acoes-col">
                        <button type="button" className="btn pequeno secundario" onClick={() => ativar(a, !a.ativo)}>{a.ativo ? 'Desativar' : 'Reativar'}</button>
                        <button type="button" className="btn pequeno perigo" onClick={() => remover(a)}>Remover</button>
                      </div>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <form className="card form secao-curta" onSubmit={adicionar} noValidate>
        <h2>Adicionar administrador</h2>
        <p>Informe o e-mail de quem vai ajudar. Depois, essa pessoa cria a conta em “Área da família” e usa o código de acesso.</p>
        <div className="duas">
          <Campo label="E-mail" id="n-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Campo label="Nome (opcional)" id="n-nome" value={nome} onChange={(e) => setNome(e.target.value)} />
        </div>
        <div><button className="btn">Autorizar</button></div>
      </form>
    </>
  )
}

function Codigo() {
  const [novo, setNovo] = useState('')
  const [rep, setRep] = useState('')
  const [erro, setErro] = useState('')
  const [ok, setOk] = useState('')
  const [busy, setBusy] = useState(false)

  async function salvar(e) {
    e.preventDefault()
    setErro(''); setOk('')
    if (novo.length < 6) return setErro('O código precisa ter pelo menos 6 caracteres.')
    if (novo !== rep) return setErro('Os códigos não são iguais.')
    if (!window.confirm('Trocar o código de acesso? Os outros administradores precisarão digitar o código novo no próximo acesso.')) return
    setBusy(true)
    const { error } = await supabase.rpc('alterar_codigo_admin', { p_novo: novo })
    setBusy(false)
    if (error) return setErro(mensagemErro(error))
    setOk('Código alterado. Avise a família o novo código por um canal seguro.')
    setNovo(''); setRep('')
  }

  return (
    <form className="card form" onSubmit={salvar} noValidate>
      <h2>Código de acesso</h2>
      <p>É o código pedido depois do e-mail e senha. Todos os administradores usam o mesmo. Você pode trocar quando quiser.</p>
      <CampoSenha label="Novo código" id="c-novo" autoComplete="off" value={novo} onChange={(e) => setNovo(e.target.value)} ajuda="Mínimo de 6 caracteres. Use algo que não seja uma data de aniversário." />
      <CampoSenha label="Repita o novo código" id="c-rep" autoComplete="off" value={rep} onChange={(e) => setRep(e.target.value)} />
      <Aviso erro={erro} ok={ok} />
      <div><button className="btn" disabled={busy}>{busy ? 'Salvando…' : 'Trocar código'}</button></div>
    </form>
  )
}

function MinhaSenha() {
  const [s1, setS1] = useState('')
  const [s2, setS2] = useState('')
  const [erro, setErro] = useState('')
  const [ok, setOk] = useState('')
  const [busy, setBusy] = useState(false)

  async function salvar(e) {
    e.preventDefault()
    setErro(''); setOk('')
    if (s1.length < 8) return setErro('Use uma senha com pelo menos 8 caracteres.')
    if (s1 !== s2) return setErro('As senhas não são iguais.')
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password: s1 })
    setBusy(false)
    if (error) return setErro('Não foi possível trocar a senha agora. Saia, entre de novo e tente outra vez.')
    setOk('Senha alterada.')
    setS1(''); setS2('')
  }

  return (
    <form className="card form" onSubmit={salvar} noValidate>
      <h2>Minha senha</h2>
      <CampoSenha label="Nova senha" id="s-nova" autoComplete="new-password" value={s1} onChange={(e) => setS1(e.target.value)} ajuda="Mínimo de 8 caracteres." />
      <CampoSenha label="Repita a nova senha" id="s-rep" autoComplete="new-password" value={s2} onChange={(e) => setS2(e.target.value)} />
      <Aviso erro={erro} ok={ok} />
      <div><button className="btn" disabled={busy}>{busy ? 'Salvando…' : 'Trocar senha'}</button></div>
    </form>
  )
}

export default function AdminContas() {
  const { sessao } = useAuth()
  const meuEmail = (sessao?.user?.email ?? '').toLowerCase()
  const abas = [
    { id: 'admins', rotulo: 'Administradores', icone: 'users', conteudo: <Administradores meuEmail={meuEmail} /> },
    { id: 'codigo', rotulo: 'Código de acesso', icone: 'key', conteudo: <Codigo /> },
    { id: 'senha', rotulo: 'Minha senha', icone: 'lock', conteudo: <MinhaSenha /> },
  ]
  return <Tabs abas={abas} rotulo="Contas e segurança" className="admin-tabs" />
}
