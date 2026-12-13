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
