import { createContext, useContext, useEffect, useState } from 'react'

// Tamanhos da fonte base (a página inteira usa rem, então tudo acompanha)
const TAMANHOS = [87.5, 100, 112.5, 125, 137.5]
const CHAVE = 'rusticidade-acessibilidade'

function ler() {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE) || '{}')
    return {
      fonte: Number.isInteger(v.fonte) && v.fonte >= 0 && v.fonte < TAMANHOS.length ? v.fonte : 1,
      tema: ['padrao', 'escuro', 'contraste'].includes(v.tema) ? v.tema : 'padrao',
    }
  } catch {
    return { fonte: 1, tema: 'padrao' }
  }
}

const Ctx = createContext(null)
export const useAcessibilidade = () => useContext(Ctx)

export function AcessibilidadeProvider({ children }) {
  const [estado, setEstado] = useState(ler)

  useEffect(() => {
    document.documentElement.style.fontSize = `${TAMANHOS[estado.fonte]}%`
    document.documentElement.dataset.tema = estado.tema
    try { localStorage.setItem(CHAVE, JSON.stringify(estado)) } catch { /* sem armazenamento: ok */ }
  }, [estado])

  const api = {
    ...estado,
    aumentar: () => setEstado((e) => ({ ...e, fonte: Math.min(e.fonte + 1, TAMANHOS.length - 1) })),
    diminuir: () => setEstado((e) => ({ ...e, fonte: Math.max(e.fonte - 1, 0) })),
    restaurar: () => setEstado((e) => ({ ...e, fonte: 1 })),
    setTema: (tema) => setEstado((e) => ({ ...e, tema })),
    minimo: estado.fonte === 0,
    maximo: estado.fonte === TAMANHOS.length - 1,
  }
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}
