import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { DEMO_QUARTOS, SITE_PADRAO } from '../lib/demo'

const Ctx = createContext({ config: SITE_PADRAO, quartos: DEMO_QUARTOS, demo: true, carregado: false, recarregar: () => {} })
export const useSite = () => useContext(Ctx)

// Campos de lista vazios no banco usam o conteúdo provisório, para a página nunca ficar vazia.
const lista = (v, padrao) => (Array.isArray(v) && v.length ? v : padrao)

export function SiteProvider({ children }) {
  const [config, setConfig] = useState(SITE_PADRAO)
  const [quartos, setQuartos] = useState(DEMO_QUARTOS)
  const [demo, setDemo] = useState(true)
  const [carregado, setCarregado] = useState(false)

  const recarregar = useCallback(async () => {
    const [c, q] = await Promise.all([
      supabase.from('configuracoes_site').select('*').eq('id', 1).maybeSingle(),
      supabase.from('quartos').select('*').eq('ativo', true).order('nome'),
    ])
    if (c.data) {
      setConfig({
        ...SITE_PADRAO, ...c.data,
        carrossel_fotos: lista(c.data.carrossel_fotos, SITE_PADRAO.carrossel_fotos),
        frases_destaque: lista(c.data.frases_destaque, SITE_PADRAO.frases_destaque),
        comodidades: lista(c.data.comodidades, SITE_PADRAO.comodidades),
      })
    }
    if (!q.error && q.data?.length) { setQuartos(q.data); setDemo(false) }
    else { setQuartos(DEMO_QUARTOS); setDemo(true) }
    setCarregado(true)
  }, [])

  useEffect(() => { recarregar() }, [recarregar])

  return <Ctx.Provider value={{ config, quartos, demo, carregado, recarregar }}>{children}</Ctx.Provider>
}
