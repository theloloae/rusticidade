import { useEffect, useState } from 'react'
import { supabase, enviarFoto, apagarFoto } from '../../lib/supabase'
import { useSite } from '../../context/Site.jsx'
import { mascaraTel, mensagemErro } from '../../lib/util'
import Campo from '../../components/Campo.jsx'

const linhas = (t) => t.split('\n').map((l) => l.trim()).filter(Boolean)

export default function AdminSite() {
  const { config, carregado, recarregar } = useSite()
  const [f, setF] = useState(null)
  const [removidas, setRemovidas] = useState([])
  const [erro, setErro] = useState('')
  const [ok, setOk] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!carregado) return
    setF((atual) => atual ?? {
      nome_hostel: config.nome_hostel,
      whatsapp: mascaraTel(config.whatsapp.replace(/^55(?=\d{10,11}$)/, '')),
      frases: config.frases_destaque.join('\n'),
      comodidades: config.comodidades.join('\n'),
      fotos: config.carrossel_fotos,
    })
  }, [config, carregado])

  if (!f) return <p role="status">Carregando…</p>

  async function subir(e) {
    const arquivos = [...e.target.files]
    e.target.value = ''
    if (!arquivos.length) return
    setErro(''); setBusy(true)
    try {
      const urls = []
      for (const a of arquivos) urls.push(await enviarFoto(a, 'carrossel'))
      setF((x) => ({ ...x, fotos: [...x.fotos, ...urls] }))
    } catch (err) { setErro(mensagemErro(err)) } finally { setBusy(false) }
  }

  const tirar = (url) => {
    setF((x) => ({ ...x, fotos: x.fotos.filter((u) => u !== url) }))
    setRemovidas((r) => [...r, url])
  }
  const mover = (i, d) => setF((x) => {
    const fotos = [...x.fotos]
    const j = i + d
    if (j < 0 || j >= fotos.length) return x
    ;[fotos[i], fotos[j]] = [fotos[j], fotos[i]]
    return { ...x, fotos }
  })

  async function salvar(e) {
    e.preventDefault()
    setErro(''); setOk('')
    setBusy(true)
    const { error } = await supabase.from('configuracoes_site').update({
      nome_hostel: f.nome_hostel.trim() || 'Rusticidade Hostel',
      whatsapp: f.whatsapp.replace(/\D/g, ''),
      frases_destaque: linhas(f.frases),
      comodidades: linhas(f.comodidades),
      carrossel_fotos: f.fotos,
    }).eq('id', 1)
    setBusy(false)
    if (error) return setErro(mensagemErro(error))
    await Promise.all(removidas.map((u) => apagarFoto(u).catch(() => {})))
    setRemovidas([])
    setOk('Site atualizado.')
    recarregar()
  }

  return (
    <form className="card form" onSubmit={salvar} noValidate>
      <h2>Página inicial</h2>
      {erro && <p className="erro" role="alert">{erro}</p>}
      {ok && <p className="ok-msg" role="status">{ok}</p>}
      <Campo label="Nome do hostel" id="s-nome" value={f.nome_hostel} onChange={(e) => setF({ ...f, nome_hostel: e.target.value })} />
      <Campo label="WhatsApp do hostel (com DDD)" id="s-whats" type="tel" value={f.whatsapp}
        onChange={(e) => setF({ ...f, whatsapp: mascaraTel(e.target.value) })} />
      <Campo label="Frases de destaque do carrossel" id="s-frases" ajuda="Uma frase por linha. Cada foto mostra uma delas, em ordem.">
        <textarea id="s-frases" aria-describedby="s-frases-ajuda" rows={4} value={f.frases} onChange={(e) => setF({ ...f, frases: e.target.value })} />
      </Campo>
      <Campo label="Comodidades" id="s-comod" ajuda="Uma por linha.">
        <textarea id="s-comod" aria-describedby="s-comod-ajuda" rows={5} value={f.comodidades} onChange={(e) => setF({ ...f, comodidades: e.target.value })} />
      </Campo>

      <fieldset>
        <legend>Fotos do carrossel</legend>
        <div className="fotos-edicao">
          {f.fotos.map((u, i) => (
            <figure key={u}>
              <img src={u} alt={`Foto ${i + 1} do carrossel`} />
              <div className="acoes">
                <button type="button" className="btn pequeno secundario" onClick={() => mover(i, -1)} disabled={i === 0} aria-label={`Mover foto ${i + 1} para antes`}>←</button>
                <button type="button" className="btn pequeno secundario" onClick={() => mover(i, 1)} disabled={i === f.fotos.length - 1} aria-label={`Mover foto ${i + 1} para depois`}>→</button>
                <button type="button" className="btn pequeno perigo" onClick={() => tirar(u)} aria-label={`Remover foto ${i + 1}`}>Remover</button>
              </div>
            </figure>
          ))}
        </div>
        <Campo label="Adicionar fotos" id="s-fotos" type="file" accept="image/*" multiple onChange={subir} disabled={busy} />
      </fieldset>

      <button className="btn" disabled={busy}>{busy ? 'Salvando…' : 'Salvar alterações'}</button>
    </form>
  )
}
