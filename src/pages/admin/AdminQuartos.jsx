import { useCallback, useEffect, useState } from 'react'
import { supabase, enviarFoto, apagarFoto } from '../../lib/supabase'
import { mensagemErro, moeda } from '../../lib/util'
import Campo from '../../components/Campo.jsx'

const novo = { id: null, nome: '', descricao: '', capacidade: 2, diaria: '', ativo: true, fotos: [], removidas: [] }

export default function AdminQuartos() {
  const [lista, setLista] = useState([])
  const [q, setQ] = useState(null) // quarto em edição
  const [erro, setErro] = useState('')
  const [ok, setOk] = useState('')
  const [busy, setBusy] = useState(false)

  const carregar = useCallback(async () => {
    const { data } = await supabase.from('quartos').select('*').order('nome')
    setLista(data ?? [])
  }, [])
  useEffect(() => { carregar() }, [carregar])

  const set = (k) => (e) => setQ((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  async function subirFotos(e) {
    const arquivos = [...e.target.files]
    e.target.value = ''
    if (!arquivos.length) return
    setErro(''); setBusy(true)
    try {
      const urls = []
      for (const a of arquivos) urls.push(await enviarFoto(a, 'quartos'))
      setQ((x) => ({ ...x, fotos: [...x.fotos, ...urls] }))
    } catch (err) { setErro(mensagemErro(err)) } finally { setBusy(false) }
  }

  const tirarFoto = (url) => setQ((x) => ({ ...x, fotos: x.fotos.filter((f) => f !== url), removidas: [...x.removidas, url] }))

  async function salvar(e) {
    e.preventDefault()
    setErro(''); setOk('')
    if (!q.nome.trim()) return setErro('Dê um nome ao quarto.')
    if (!(Number(q.capacidade) >= 1)) return setErro('A capacidade precisa ser de pelo menos 1 pessoa.')
    if (q.diaria === '' || Number(q.diaria) < 0) return setErro('Informe o valor da diária.')
    setBusy(true)
    const dados = {
      nome: q.nome.trim(), descricao: q.descricao.trim(), capacidade: Number(q.capacidade),
      diaria: Number(q.diaria), ativo: q.ativo, fotos: q.fotos,
    }
    const { error } = q.id
      ? await supabase.from('quartos').update(dados).eq('id', q.id)
      : await supabase.from('quartos').insert(dados)
    setBusy(false)
    if (error) return setErro(mensagemErro(error))
    await Promise.all(q.removidas.map((u) => apagarFoto(u).catch(() => {})))
    setOk('Quarto salvo.')
    setQ(null)
    carregar()
  }

  async function remover(r) {
    if (!window.confirm(`Remover o quarto "${r.nome}"? Isso não pode ser desfeito.`)) return
    setErro(''); setOk('')
    const { error } = await supabase.from('quartos').delete().eq('id', r.id)
    if (error) {
      return setErro(error.code === '23503'
        ? 'Este quarto tem reservas no histórico e não pode ser removido. Desative-o para tirá-lo do site.'
        : mensagemErro(error))
    }
    await Promise.all((r.fotos ?? []).map((u) => apagarFoto(u).catch(() => {})))
    setOk('Quarto removido.')
    carregar()
  }

  return (
    <>
      {erro && <p className="erro" role="alert">{erro}</p>}
      {ok && <p className="ok-msg" role="status">{ok}</p>}

      {!q && (
        <>
          <button type="button" className="btn" onClick={() => { setQ(novo); setOk('') }}>+ Adicionar quarto</button>
          <div className="lista-cards">
            {lista.map((r) => (
              <article key={r.id} className="card linha-quarto">
                {r.fotos?.[0] ? <img src={r.fotos[0]} alt={`Foto de ${r.nome}`} /> : <div className="sem-foto">Sem foto</div>}
                <div>
                  <h2>{r.nome} {!r.ativo && <span className="badge cancel">Inativo</span>}</h2>
                  <p>Até {r.capacidade} pessoas · {moeda(r.diaria)} por noite</p>
                  <div className="acoes">
                    <button type="button" className="btn pequeno" onClick={() => { setQ({ ...r, removidas: [] }); setOk('') }}>Editar</button>
                    <button type="button" className="btn pequeno perigo" onClick={() => remover(r)}>Remover</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          {lista.length === 0 && <p>Nenhum quarto cadastrado ainda.</p>}
        </>
      )}

      {q && (
        <form className="card form" onSubmit={salvar} noValidate>
          <h2>{q.id ? 'Editar quarto' : 'Novo quarto'}</h2>
          <Campo label="Nome do quarto" id="q-nome" value={q.nome} onChange={set('nome')} />
          <Campo label="Descrição" id="q-desc">
            <textarea id="q-desc" rows={4} value={q.descricao} onChange={set('descricao')} />
          </Campo>
          <div className="duas">
            <Campo label="Capacidade (pessoas)" id="q-cap" type="number" min="1" value={q.capacidade} onChange={set('capacidade')} />
            <Campo label="Diária (R$)" id="q-di" type="number" min="0" step="0.01" value={q.diaria} onChange={set('diaria')} />
          </div>
          <label className="check"><input type="checkbox" checked={q.ativo} onChange={set('ativo')} /> Quarto ativo (aparece no site)</label>

          <fieldset>
            <legend>Fotos</legend>
            <div className="fotos-edicao">
              {q.fotos.map((f, i) => (
                <figure key={f}>
                  <img src={f} alt={`Foto ${i + 1} do quarto`} />
                  <button type="button" className="btn pequeno perigo" onClick={() => tirarFoto(f)} aria-label={`Remover foto ${i + 1}`}>Remover</button>
                </figure>
              ))}
            </div>
            <Campo label="Adicionar fotos" id="q-fotos" type="file" accept="image/*" multiple onChange={subirFotos} disabled={busy} />
          </fieldset>

          <div className="acoes">
            <button className="btn" disabled={busy}>{busy ? 'Salvando…' : 'Salvar quarto'}</button>
            <button type="button" className="btn secundario" onClick={() => setQ(null)}>Cancelar</button>
          </div>
        </form>
      )}
    </>
  )
}
