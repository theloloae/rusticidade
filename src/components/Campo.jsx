import { useState } from 'react'
import Icone from './Icone.jsx'

// Campo de formulário com rótulo sempre visível (acessibilidade).
export default function Campo({ label, id, ajuda, children, ...props }) {
  return (
    <div className="campo">
      <label htmlFor={id}>{label}</label>
      {children ?? <input id={id} aria-describedby={ajuda ? `${id}-ajuda` : undefined} {...props} />}
      {ajuda && <small id={`${id}-ajuda`}>{ajuda}</small>}
    </div>
  )
}

// Campo de senha com botão para mostrar/ocultar.
export function CampoSenha({ label, id, ajuda, ...props }) {
  const [ver, setVer] = useState(false)
  return (
    <div className="campo">
      <label htmlFor={id}>{label}</label>
      <div className="campo-senha">
        <input id={id} type={ver ? 'text' : 'password'} aria-describedby={ajuda ? `${id}-ajuda` : undefined} {...props} />
        <button type="button" onClick={() => setVer((v) => !v)} aria-label={ver ? 'Ocultar senha' : 'Mostrar senha'} aria-pressed={ver}>
          <Icone nome={ver ? 'eyeoff' : 'eye'} />
        </button>
      </div>
      {ajuda && <small id={`${id}-ajuda`}>{ajuda}</small>}
    </div>
  )
}
