import { useEffect, useRef, useState } from 'react'

// Faz o bloco surgir suavemente ao rolar a página (desligado para quem prefere menos movimento).
export default function Reveal({ children, atraso = 0, className = '', ...resto }) {
  const ref = useRef(null)
  const [visivel, setVisivel] = useState(false)

  useEffect(() => {
    const reduz = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduz || !('IntersectionObserver' in window)) { setVisivel(true); return }
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setVisivel(true); obs.disconnect() }
    }, { threshold: 0.1 })
    obs.observe(ref.current)
    return () => obs.disconnect()
  }, [])

  return (
    <div ref={ref} className={`reveal ${visivel ? 'vis' : ''} ${className}`} style={{ transitionDelay: `${atraso}ms` }} {...resto}>
      {children}
    </div>
  )
}
