export const soDigitos = (v) => String(v ?? '').replace(/\D/g, '')

export const moeda = (n) =>
  Number(n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

// "2026-12-24" -> "24/12/2026" (sem passar por Date, para não mudar o dia por fuso horário)
export const dataBR = (s) => (s ? s.split('-').reverse().join('/') : '')

const utc = (s) => {
  const [a, m, d] = s.split('-').map(Number)
  return Date.UTC(a, m - 1, d)
}
export const noitesEntre = (ini, fim) =>
  ini && fim ? Math.round((utc(fim) - utc(ini)) / 86400000) : 0

const dois = (n) => String(n).padStart(2, '0')
export const hojeISO = () => {
  const d = new Date()
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`
}
export const somarDias = (s, n) => {
  const d = new Date(utc(s) + n * 86400000)
  return `${d.getUTCFullYear()}-${dois(d.getUTCMonth() + 1)}-${dois(d.getUTCDate())}`
}

export const mascaraCPF = (v) =>
  soDigitos(v).slice(0, 11)
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2')

export const mascaraTel = (v) => {
  const d = soDigitos(v).slice(0, 11)
  if (d.length <= 2) return d
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

export function cpfValido(v) {
  const c = soDigitos(v)
  if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false
  const dv = (n) => {
    let soma = 0
    for (let i = 0; i < n; i++) soma += Number(c[i]) * (n + 1 - i)
    const r = (soma * 10) % 11
    return r === 10 ? 0 : r
  }
  return dv(9) === Number(c[9]) && dv(10) === Number(c[10])
}

// Status sempre com ícone + texto (nunca só cor)
export const STATUS = {
  confirmada: { rotulo: 'Confirmada', icone: '✓', cls: 'ok' },
  aguardando_pagamento: { rotulo: 'Aguardando pagamento', icone: '◔', cls: 'pend' },
  cancelada: { rotulo: 'Cancelada', icone: '✕', cls: 'cancel' },
  expirada: { rotulo: 'Expirada', icone: '✕', cls: 'cancel' },
  bloqueio_manual: { rotulo: 'Bloqueio manual', icone: '■', cls: 'bloq' },
}

export const FORMA = {
  pix: 'Pix', credito: 'Cartão de crédito', debito: 'Cartão de débito', boleto: 'Boleto', balcao: 'Balcão',
}

export const mensagemErro = (e) => e?.message || 'Algo deu errado. Tente novamente.'
