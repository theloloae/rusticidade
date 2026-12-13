import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'

const padrao = {
  nome_hostel: 'Rusticidade Hostel',
  carrossel_fotos: [],
  frases_destaque: ['Acolhimento de família, do jeito que você merece.'],
  comodidades: [],
  whatsapp: '',
}

const Ctx = createContext({ config: padrao, carregado: false, recarregar: () => {} })
export const useSite = () => useContext(Ctx)

export function SiteProvider({ children }) {
  const [config, setConfig] = useState(padrao)
  const [carregado, setCarregado] = useState(false)

  const recarregar = useCallback(async () => {
    const { data } = await supabase.from('configuracoes_site').select('*').eq('id', 1).maybeSingle()
    if (data) setConfig({ ...padrao, ...data })
    setCarregado(true)
  }, [])

  useEffect(() => { recarregar() }, [recarregar])

  return <Ctx.Provider value={{ config, carregado, recarregar }}>{children}</Ctx.Provider>
}
