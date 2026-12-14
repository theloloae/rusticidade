import { useEffect, useState } from 'react'

// Hero em carrossel: fotos que se alternam, frases de destaque e o conteúdo principal (children) por cima.
// Acessível: botões de anterior/próxima/pausar, pausa ao focar ou passar o mouse e começa parado
// para quem prefere menos movimento.
export default function Carrossel({ fotos, frases, nome, children }) {
  const [i, setI] = useState(0)
  const [pausado, setPausado] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  const [sobre, setSobre] = useState(false)
  const total = fotos.length

  useEffect(() => {
    if (total < 2 || pausado || sobre) return
    const t = setInterval(() => setI((x) => (x + 1) % total), 6500)
    return () => clearInterval(t)
  }, [total, pausado, sobre])
  useEffect(() => { if (i >= total) setI(0) }, [total, i])

  const frase = frases?.length ? frases[i % frases.length] : ''
  const ir = (n) => setI((n + total) % total)

  return (
    <section
      className="hero" aria-roledescription="carrossel" aria-label={`Fotos de ${nome}`}
      onMouseEnter={() => setSobre(true)} onMouseLeave={() => setSobre(false)}
      onFocus={() => setSobre(true)} onBlur={() => setSobre(false)}
    >
      {total > 0 ? fotos.map((f, n) => (
        <img key={f} src={f} loading={n === 0 ? 'eager' : 'lazy'} alt={`${nome}: foto ${n + 1} de ${total}`}
          className={n === i ? 'ativa' : ''} aria-hidden={n !== i} />
      )) : <div className="hero-vazio" aria-hidden="true" />}
      <div className="hero-veu" aria-hidden="true" />
      <div className="container hero-conteudo">
        {children}
        {frase && <p className="hero-frase" aria-live={pausado || sobre ? 'polite' : 'off'} key={frase}>{frase}</p>}
      </div>
      {total > 1 && (
        <div className="hero-ctrl">
          <button type="button" onClick={() => ir(i - 1)} aria-label="Foto anterior">‹</button>
          <div className="pontos" role="group" aria-label="Escolher foto">
            {fotos.map((f, n) => (
              <button key={f} type="button" className={n === i ? 'ativo' : ''} aria-label={`Foto ${n + 1}`} aria-current={n === i} onClick={() => setI(n)} />
            ))}
          </div>
          <button type="button" onClick={() => setPausado((p) => !p)} aria-pressed={pausado}>{pausado ? '▶ Retomar' : '❚❚ Pausar'}</button>
          <button type="button" onClick={() => ir(i + 1)} aria-label="Próxima foto">›</button>
        </div>
      )}
    </section>
  )
}
