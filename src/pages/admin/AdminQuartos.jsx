import { useCallback, useEffect, useState } from 'react'
import { supabase, enviarFoto, apagarFoto } from '../../lib/supabase'
import { mensagemErro, moeda } from '../../lib/util'
import Campo from '../../components/Campo.jsx'

const novo = { id: null, nome: '', descricao: '', capacidade: 2, diaria: '', ativo: true, fotos: [], removidas: [], comodidadesTxt: '' }
const arred = (n) => Math.round(n * 100) / 100

export default function AdminQuartos() {
  const [lista, setLista] = useState([])
  const [q, setQ] = useState(null) // quarto em edição
  const [erro, setErro] = useState('')
  const [ok, setOk] = useState('')
  const [busy, setBusy] = useState(false)
  const [pct, setPct] = useState('10')
  const [precos, setPrecos] = useState({})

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
      comodidades: q.comodidadesTxt.split('\n').map((c) => c.trim()).filter(Boolean),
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

  // Sobe ou baixa o preço de todos os quartos de uma vez (percentual; negativo = baixar)
  async function reajustar(sinal) {
    setErro(''); setOk('')
    const p = Number(String(pct).replace(',', '.'))
    if (!(p > 0 && p <= 100)) return setErro('Informe um percentual entre 0 e 100.')
    const fator = 1 + (sinal * p) / 100
    if (!window.confirm(`${sinal > 0 ? 'Subir' : 'Baixar'} a diária de ${lista.length} quarto(s) em ${p}%?`)) return
    setBusy(true)
    const res = await Promise.all(lista.map((r) => supabase.from('quartos').update({ diaria: arred(Number(r.diaria) * fator) }).eq('id', r.id)))
    setBusy(false)
    const falha = res.find((x) => x.error)
    if (falha) return setErro(mensagemErro(falha.error))
    setOk(`Preços ${sinal > 0 ? 'aumentados' : 'reduzidos'} em ${p}%.`)
    carregar()
  }

  async function salvarPreco(r) {
    setErro(''); setOk('')
    const v = Number(String(precos[r.id]).replace(',', '.'))
    if (!(v >= 0)) return setErro('Informe um valor válido.')
    const { error } = await supabase.from('quartos').update({ diaria: arred(v) }).eq('id', r.id)
    if (error) return setErro(mensagemErro(error))
    setPrecos((x) => { const n = { ...x }; delete n[r.id]; return n })
    setOk(`Diária de ${r.nome} atualizada.`)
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
          <div className="card form">
            <h2>Reajuste de preços</h2>
            <p>Sobe ou baixa a diária de todos os quartos de uma vez. Reservas já feitas não mudam.</p>
            <div className="reajuste">
              <Campo label="Percentual (%)" id="q-pct" type="number" min="1" max="100" step="0.5" value={pct} onChange={(e) => setPct(e.target.value)} />
              <button type="button" className="btn" disabled={busy || !lista.length} onClick={() => reajustar(1)}>▲ Subir preços</button>
              <button type="button" className="btn secundario" disabled={busy || !lista.length} onClick={() => reajustar(-1)}>▼ Baixar preços</button>
            </div>
          </div>
          <button type="button" className="btn" onClick={() => { setQ(novo); setOk('') }}>+ Adicionar quarto</button>
          <div className="lista-cards">
            {lista.map((r) => (
              <article key={r.id} className="card linha-quarto">
                {r.fotos?.[0] ? <img src={r.fotos[0]} alt={`Foto de ${r.nome}`} /> : <div className="sem-foto">Sem foto</div>}
                <div>
                  <h2>{r.nome} {!r.ativo && <span className="badge cancel">Inativo</span>}</h2>
                  <p>Até {r.capacidade} pessoas · {moeda(r.diaria)} por noite</p>
                  <div className="preco-inline">
                    <label htmlFor={`p-${r.id}`} className="so-leitor">Nova diária de {r.nome}</label>
                    <input id={`p-${r.id}`} type="number" min="0" step="0.01" placeholder="Nova diária"
                      value={precos[r.id] ?? ''} onChange={(e) => setPrecos((x) => ({ ...x, [r.id]: e.target.value }))} />
                    <button type="button" className="btn pequeno" disabled={precos[r.id] === undefined || precos[r.id] === ''} onClick={() => salvarPreco(r)}>Salvar preço</button>
                  </div>
                  <div className="acoes">
                    <button type="button" className="btn pequeno" onClick={() => { setQ({ ...r, removidas: [], comodidadesTxt: (r.comodidades ?? []).join('\n') }); setOk('') }}>Editar</button>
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
          <Campo label="Comodidades (uma por linha)" id="q-com">
            <textarea id="q-com" rows={4} placeholder={'Ar-condicionado\nWi-Fi\nBanheiro privativo'} value={q.comodidadesTxt} onChange={set('comodidadesTxt')} />
          </Campo>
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
