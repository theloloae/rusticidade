import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const chave = import.meta.env.VITE_SUPABASE_ANON_KEY

// Se as variáveis ainda não foram configuradas, o site abre e mostra um aviso em vez de quebrar.
export const configurado = Boolean(url && chave)
export const supabase = createClient(url || 'http://localhost', chave || 'sem-chave')

export const BUCKET = 'hostel-fotos'

// Envia uma foto para o Storage e devolve o endereço público.
export async function enviarFoto(arquivo, pasta) {
  const ext = (arquivo.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '')
  const caminho = `${pasta}/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from(BUCKET).upload(caminho, arquivo, {
    cacheControl: '31536000',
    contentType: arquivo.type || undefined,
  })
  if (error) throw error
  return supabase.storage.from(BUCKET).getPublicUrl(caminho).data.publicUrl
}

// Apaga do Storage a foto de um endereço público (não faz nada se não for do nosso bucket).
export async function apagarFoto(urlPublica) {
  const marca = `/${BUCKET}/`
  const i = urlPublica.indexOf(marca)
  if (i < 0) return
  await supabase.storage.from(BUCKET).remove([decodeURIComponent(urlPublica.slice(i + marca.length))])
}
