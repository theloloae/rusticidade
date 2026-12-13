import { useState } from 'react'
import { dataBR } from '../lib/util'

function Copiar({ texto, rotulo }) {
  const [ok, setOk] = useState(false)
  return (
    <button
      type="button" className="btn secundario"
      onClick={async () => {
        try { await navigator.clipboard.writeText(texto); setOk(true); setTimeout(() => setOk(false), 2500) } catch { /* o campo acima pode ser copiado à mão */ }
      }}
    >
      {ok ? '✓ Copiado!' : rotulo}
    </button>
  )
}

const hora = (iso) => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

// Mostra o QR Code do Pix ou o boleto de uma cobrança já criada.
export default function PagamentoInfo({ dados }) {
  if (!dados) return null
  const { pix, boleto } = dados
  if (pix?.copia_cola) {
    return (
      <div className="pag-info">
        <h3>Pague com Pix</h3>
        {pix.qr_base64 && (
          <img className="qr" alt="QR Code do Pix. Escaneie com o app do seu banco." src={`data:image/png;base64,${pix.qr_base64}`} />
        )}
        <label htmlFor="pix-codigo">Pix copia e cola</label>
        <textarea id="pix-codigo" readOnly rows={4} value={pix.copia_cola} onFocus={(e) => e.target.select()} />
        <Copiar texto={pix.copia_cola} rotulo="Copiar código Pix" />
        <p>Válido até {hora(pix.expira_em)}. A confirmação é automática assim que o pagamento cair.</p>
      </div>
    )
  }
  if (boleto) {
    return (
      <div className="pag-info">
        <h3>Boleto bancário</h3>
        {boleto.codigo && (
          <>
            <label htmlFor="boleto-codigo">Código de barras</label>
            <textarea id="boleto-codigo" readOnly rows={3} value={boleto.codigo} onFocus={(e) => e.target.select()} />
            <Copiar texto={boleto.codigo} rotulo="Copiar código de barras" />
          </>
        )}
        {boleto.pdf && (
          <p>
            <a className="btn" href={boleto.pdf} target="_blank" rel="noopener noreferrer">Abrir boleto em PDF</a>
          </p>
        )}
        <p>Vencimento: {dataBR(boleto.vencimento.slice(0, 10))}. O pagamento por boleto pode levar até 2 dias úteis para ser confirmado.</p>
      </div>
    )
  }
  return null
}
