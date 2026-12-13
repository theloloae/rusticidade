import { useEffect, useState } from 'react'

// Carrossel acessível: botões de anterior/próximo/pausar, pausa ao focar ou passar o mouse,
// e começa parado para quem prefere menos movimento.
export default function Carrossel({ fotos, frases, nome }) {
  const [i, setI] = useState(0)
  const [pausado, setPausado] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  const [sobre, setSobre] = useState(false)
  const total = fotos.length

  useEffect(() => {
    if (total < 2 || pausado || sobre) return
    const t = setInterval(() => setI((x) => (x + 1) % total), 6000)
    return () => clearInterval(t)
  }, [total, pausado, sobre])

  useEffect(() => { if (i >= total) setI(0) }, [total, i])

  const frase = frases?.length ? frases[i % frases.length] : ''
  const ir = (n) => setI((n + total) % total)

  return (
    <section
      className="carrossel" aria-roledescription="carrossel" aria-label={`Fotos de ${nome}`}
      onMouseEnter={() => setSobre(true)} onMouseLeave={() => setSobre(false)}
      onFocus={() => setSobre(true)} onBlur={() => setSobre(false)}
    >
      {total > 0 ? (
        fotos.map((f, n) => (
          <img
            key={f} src={f} loading={n === 0 ? 'eager' : 'lazy'}
            alt={`${nome}: foto ${n + 1} de ${total}`}
            className={n === i ? 'ativa' : ''} aria-hidden={n !== i}
          />
        ))
      ) : (
        <div className="carrossel-vazio" aria-hidden="true" />
      )}
      <div className="carrossel-texto">
        <p className="frase" aria-live={pausado || sobre ? 'polite' : 'off'}>{frase}</p>
      </div>
      {total > 1 && (
        <div className="carrossel-ctrl">
          <button type="button" onClick={() => ir(i - 1)} aria-label="Foto anterior">‹</button>
          <button type="button" onClick={() => setPausado((p) => !p)} aria-pressed={pausado}>
            {pausado ? '▶ Retomar' : '❚❚ Pausar'}
          </button>
          <button type="button" onClick={() => ir(i + 1)} aria-label="Próxima foto">›</button>
        </div>
      )}
    </section>
  )
}
