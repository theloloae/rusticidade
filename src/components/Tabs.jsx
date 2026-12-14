import { useId, useRef, useState } from 'react'
import Icone from './Icone.jsx'

// Abas acessíveis: setas, Home e End navegam entre elas; Tab entra no painel.
// Pode ser controlada (valor + aoMudar) ou livre (inicial).
export default function Tabs({ abas, rotulo, inicial, valor, aoMudar, className = '' }) {
  const uid = useId()
  const [interna, setInterna] = useState(inicial ?? abas[0]?.id)
  const refs = useRef({})
  const ativa = valor ?? interna
  const ids = abas.map((a) => a.id)

  const escolher = (id) => { setInterna(id); aoMudar?.(id) }
  function teclado(e) {
    const i = ids.indexOf(ativa)
    let novo = null
    if (e.key === 'ArrowRight') novo = ids[(i + 1) % ids.length]
    else if (e.key === 'ArrowLeft') novo = ids[(i - 1 + ids.length) % ids.length]
    else if (e.key === 'Home') novo = ids[0]
    else if (e.key === 'End') novo = ids[ids.length - 1]
    if (novo) {
      e.preventDefault()
      escolher(novo)
      refs.current[novo]?.focus()
    }
  }

  return (
    <div className={`tabs ${className}`}>
      <div className="tabs-lista" role="tablist" aria-label={rotulo} onKeyDown={teclado}>
        {abas.map((a) => (
          <button
            key={a.id} type="button" role="tab" ref={(el) => { refs.current[a.id] = el }}
            id={`${uid}-t-${a.id}`} aria-controls={`${uid}-p-${a.id}`} aria-selected={ativa === a.id}
            tabIndex={ativa === a.id ? 0 : -1} onClick={() => escolher(a.id)}
          >
            {a.icone && <Icone nome={a.icone} tamanho={18} />}
            {a.rotulo}
          </button>
        ))}
      </div>
      {abas.map((a) => (
        <div
          key={a.id} role="tabpanel" id={`${uid}-p-${a.id}`} aria-labelledby={`${uid}-t-${a.id}`}
          hidden={ativa !== a.id} tabIndex={0} className="tabs-painel"
        >
          {ativa === a.id && a.conteudo}
        </div>
      ))}
    </div>
  )
}
