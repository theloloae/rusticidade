import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/Auth.jsx'
import { dataBR, mensagemErro, moeda, noitesEntre, soDigitos } from '../lib/util'
import Campo from '../components/Campo.jsx'
import PagamentoInfo from '../components/PagamentoInfo.jsx'

const DATA = /^\d{4}-\d{2}-\d{2}$/
const METODOS = [
  ['pix', 'Pix'],
  ['credito', 'Cartão de crédito'],
  ['debito', 'Cartão de débito'],
  ['boleto', 'Boleto bancário'],
]

function carregarMercadoPago() {
  return new Promise((ok, falha) => {
    if (window.MercadoPago) return ok()
    const s = document.createElement('script')
    s.src = 'https://sdk.mercadopago.com/js/v2'
    s.onload = ok
    s.onerror = () => falha(new Error('Não foi possível carregar o módulo de cartão. Tente Pix ou boleto.'))
    document.head.appendChild(s)
  })
}

const DETALHES_RECUSA = {
  cc_rejected_insufficient_amount: 'saldo insuficiente',
  cc_rejected_bad_filled_security_code: 'código de segurança incorreto',
  cc_rejected_bad_filled_date: 'validade incorreta',
  cc_rejected_bad_filled_other: 'dados do cartão incorretos',
  cc_rejected_call_for_authorize: 'é preciso autorizar com o banco',
}

export default function Checkout() {
  const [sp] = useSearchParams()
  const { sessao } = useAuth()
  const qid = sp.get('quarto')
  const ini = sp.get('in') || ''
  const fim = sp.get('out') || ''
  const n = Number(sp.get('n') || 1)
  const noites = noitesEntre(ini, fim)
  const paramsOk = Boolean(qid) && DATA.test(ini) && DATA.test(fim) && noites > 0 && n >= 1

  const [estado, setEstado] = useState('carregando') // carregando | ok | indisponivel
  const [quarto, setQuarto] = useState(null)
  const [reserva, setReserva] = useState(null)
  const [pagamento, setPagamento] = useState(null)
  const [pago, setPago] = useState(false)
  const [metodo, setMetodo] = useState('pix')
  const [busy, setBusy] = useState(false)
  const [erro, setErro] = useState('')

  const [cartao, setCartao] = useState({ numero: '', nome: '', validade: '', cvv: '' })
  const [infoCartao, setInfoCartao] = useState(null) // { id, issuer }
  const [parcelas, setParcelas] = useState([])
  const [parcela, setParcela] = useState('1')
  const [endereco, setEndereco] = useState({ cep: '', rua: '', numero: '', bairro: '', cidade: '', uf: '' })
  const mpRef = useRef(null)

  const ehCartao = metodo === 'credito' || metodo === 'debito'
  const total = reserva ? Number(reserva.valor_total) : quarto ? Number(quarto.diaria) * noites : 0
  const bin = soDigitos(cartao.numero).slice(0, 8)

  // Carrega o quarto; se o hóspede já tinha uma reserva pendente igual, retoma de onde parou.
  useEffect(() => {
    if (!paramsOk || !sessao) return
    let vivo = true
    ;(async () => {
      const { data: q } = await supabase.from('quartos').select('*').eq('id', qid).maybeSingle()
      if (!vivo) return
      if (!q) return setEstado('indisponivel')
      setQuarto(q)
      const { data: minha } = await supabase.from('reservas').select('*')
        .eq('usuario_id', sessao.user.id).eq('quarto_id', qid).eq('check_in', ini).eq('check_out', fim)
        .eq('status', 'aguardando_pagamento').gt('expira_em', new Date().toISOString()).limit(1).maybeSingle()
      if (!vivo) return
      if (minha) {
        setReserva(minha)
        if (['pix', 'boleto'].includes(minha.forma_pagamento) && minha.pagamento_dados) {
          setMetodo(minha.forma_pagamento)
          setPagamento({ status: 'pending', ...minha.pagamento_dados })
        }
        return setEstado('ok')
      }
      const { data: livres } = await supabase.rpc('quartos_disponiveis', { p_check_in: ini, p_check_out: fim, p_hospedes: n })
      if (!vivo) return
      setEstado((livres ?? []).some((x) => x.id === qid) ? 'ok' : 'indisponivel')
    })()
    return () => { vivo = false }
  }, [paramsOk, sessao, qid, ini, fim, n])

  // Depois de criar a reserva, confere a cada 4s se o pagamento já foi confirmado
  useEffect(() => {
    if (!reserva || pago) return
    const t = setInterval(async () => {
      const { data } = await supabase.from('reservas').select('status').eq('id', reserva.id).maybeSingle()
      if (data?.status === 'confirmada') setPago(true)
      if (data?.status === 'cancelada') {
        setReserva(null); setPagamento(null)
        setErro('Esta reserva foi cancelada ou o prazo acabou. Faça uma nova busca.')
      }
    }, 4000)
    return () => clearInterval(t)
  }, [reserva, pago])

  // Cartão: reconhece a bandeira e as parcelas assim que o número tem 6+ dígitos
  useEffect(() => {
    if (!ehCartao || estado !== 'ok') return
    carregarMercadoPago()
      .then(() => { mpRef.current ??= new window.MercadoPago(import.meta.env.VITE_MP_PUBLIC_KEY, { locale: 'pt-BR' }) })
      .catch((e) => setErro(e.message))
  }, [ehCartao, estado])

  useEffect(() => {
    if (!ehCartao || bin.length < 6 || !mpRef.current) { setInfoCartao(null); setParcelas([]); return }
    let vivo = true
    ;(async () => {
      try {
        const tipo = metodo === 'credito' ? 'credit_card' : 'debit_card'
        const m = await mpRef.current.getPaymentMethods({ bin })
        const pm = (m.results ?? []).find((x) => x.payment_type_id === tipo)
        if (!vivo) return
        if (!pm) {
          setInfoCartao(null)
          return setErro(`Este cartão não aceita ${metodo === 'credito' ? 'crédito' : 'débito'}. Tente outra forma de pagamento.`)
        }
        setErro('')
        setInfoCartao({ id: pm.id, issuer: pm.issuer?.id })
        if (metodo === 'credito') {
          const i = await mpRef.current.getInstallments({ amount: String(total), bin, paymentTypeId: 'credit_card' })
          if (vivo) { setParcelas(i?.[0]?.payer_costs ?? []); setParcela('1') }
        }
      } catch { /* o usuário ainda está digitando */ }
    })()
    return () => { vivo = false }
  }, [ehCartao, bin, metodo, total])

  async function tokenizar() {
    if (!mpRef.current) throw new Error('O módulo de cartão ainda está carregando. Aguarde um instante.')
    if (!infoCartao) throw new Error('Confira o número do cartão.')
    const [mm, aa] = cartao.validade.split('/')
    if (!mm || !aa || aa.length !== 2) throw new Error('Informe a validade no formato MM/AA.')
    const tok = await mpRef.current.createCardToken({
      cardNumber: soDigitos(cartao.numero),
      cardholderName: cartao.nome.trim(),
      cardExpirationMonth: mm,
      cardExpirationYear: `20${aa}`,
      securityCode: soDigitos(cartao.cvv),
      identificationType: 'CPF',
      identificationNumber: (await supabase.from('profiles').select('cpf').eq('id', sessao.user.id).single()).data?.cpf,
    })
    return { token: tok.id, payment_method_id: infoCartao.id, issuer_id: infoCartao.issuer, installments: Number(parcela) }
  }

  async function pagar() {
    setErro(''); setBusy(true)
    try {
      let r = reserva
      if (!r) {
        const { data, error } = await supabase.rpc('criar_reserva', { p_quarto: quarto.id, p_check_in: ini, p_check_out: fim, p_hospedes: n })
        if (error) throw error
        r = data
        setReserva(r)
      }
      const body = { reserva_id: r.id, metodo }
      if (ehCartao) body.cartao = await tokenizar()
      if (metodo === 'boleto') body.endereco = endereco
      const { data, error } = await supabase.functions.invoke('criar-pagamento', { body })
      if (error) {
        let msg = error.message
        try { msg = (await error.context.json()).erro || msg } catch { /* mantém a mensagem padrão */ }
        throw new Error(msg)
      }
      if (data.status === 'approved') setPago(true)
      if (data.status === 'rejected') {
        const motivo = DETALHES_RECUSA[data.detalhe]
        throw new Error(`Pagamento recusado${motivo ? `: ${motivo}` : ''}. Confira os dados ou use outra forma de pagamento.`)
      }
      setPagamento(data)
    } catch (e) {
      setErro(mensagemErro(e))
    } finally {
      setBusy(false)
    }
  }

  if (!paramsOk) {
    return <div className="container estreito secao"><p className="erro">Link de reserva inválido.</p><Link to="/" className="btn">Escolher datas</Link></div>
  }
  if (estado === 'carregando') return <p className="centro" role="status">Carregando…</p>
  if (estado === 'indisponivel') {
    return (
      <div className="container estreito secao">
        <h1>Quarto indisponível</h1>
        <p>Este quarto não está mais livre nessas datas.</p>
        <Link to="/" className="btn">Buscar outras datas</Link>
      </div>
    )
  }

  const setC = (k) => (e) => setCartao((c) => ({ ...c, [k]: e.target.value }))
  const setE = (k) => (e) => setEndereco((x) => ({ ...x, [k]: e.target.value }))

  return (
    <div className="container secao checkout">
      <h1>Fechar reserva</h1>

      <section className="card resumo" aria-labelledby="h-resumo">
        <h2 id="h-resumo">{quarto.nome}</h2>
        <dl>
          <div><dt>Entrada</dt><dd>{dataBR(ini)}</dd></div>
          <div><dt>Saída</dt><dd>{dataBR(fim)}</dd></div>
          <div><dt>Hóspedes</dt><dd>{n}</dd></div>
          <div><dt>Noites</dt><dd>{noites}</dd></div>
          <div className="total-linha"><dt>Total</dt><dd>{moeda(total)}</dd></div>
        </dl>
      </section>

      {pago ? (
        <section className="card sucesso" role="status">
          <h2>✓ Reserva confirmada!</h2>
          <p>Pagamento recebido. Você pode ver e imprimir o comprovante em Minhas reservas.</p>
          <Link to="/minhas-reservas" className="btn">Ver minhas reservas</Link>
        </section>
      ) : (
        <>
          {(!pagamento || ehCartao) && (
            <fieldset className="card metodos" disabled={busy}>
              <legend>Como você quer pagar?</legend>
              {METODOS.map(([id, nome]) => (
                <label key={id} className={`metodo ${metodo === id ? 'sel' : ''}`}>
                  <input type="radio" name="metodo" value={id} checked={metodo === id}
                    onChange={() => { setMetodo(id); setPagamento(null); setErro('') }} />
                  {nome}
                </label>
              ))}
            </fieldset>
          )}

          {ehCartao && !pagamento && (
            <div className="card form">
              <Campo label="Número do cartão" id="c-num" inputMode="numeric" autoComplete="cc-number" value={cartao.numero}
                onChange={(e) => setCartao((c) => ({ ...c, numero: soDigitos(e.target.value).slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 ') }))} />
              <Campo label="Nome impresso no cartão" id="c-nome" autoComplete="cc-name" value={cartao.nome} onChange={setC('nome')} />
              <div className="duas">
                <Campo label="Validade (MM/AA)" id="c-val" inputMode="numeric" autoComplete="cc-exp" placeholder="MM/AA" value={cartao.validade}
                  onChange={(e) => setCartao((c) => ({ ...c, validade: soDigitos(e.target.value).slice(0, 4).replace(/(\d{2})(?=\d)/, '$1/') }))} />
                <Campo label="Código de segurança" id="c-cvv" inputMode="numeric" autoComplete="cc-csc" value={cartao.cvv}
                  onChange={(e) => setCartao((c) => ({ ...c, cvv: soDigitos(e.target.value).slice(0, 4) }))} />
              </div>
              {metodo === 'credito' && parcelas.length > 0 && (
                <Campo label="Parcelas" id="c-parc">
                  <select id="c-parc" value={parcela} onChange={(e) => setParcela(e.target.value)}>
                    {parcelas.map((p) => <option key={p.installments} value={p.installments}>{p.recommended_message}</option>)}
                  </select>
                </Campo>
              )}
            </div>
          )}

          {metodo === 'boleto' && !pagamento && (
            <div className="card form">
              <p>O boleto exige o endereço de cobrança.</p>
              <Campo label="CEP" id="b-cep" inputMode="numeric" autoComplete="postal-code" value={endereco.cep} onChange={setE('cep')} />
              <Campo label="Rua" id="b-rua" autoComplete="address-line1" value={endereco.rua} onChange={setE('rua')} />
              <div className="duas">
                <Campo label="Número" id="b-num" value={endereco.numero} onChange={setE('numero')} />
                <Campo label="Bairro" id="b-bai" value={endereco.bairro} onChange={setE('bairro')} />
              </div>
              <div className="duas">
                <Campo label="Cidade" id="b-cid" autoComplete="address-level2" value={endereco.cidade} onChange={setE('cidade')} />
                <Campo label="UF" id="b-uf" maxLength={2} autoComplete="address-level1" value={endereco.uf}
                  onChange={(e) => setEndereco((x) => ({ ...x, uf: e.target.value.toUpperCase() }))} />
              </div>
            </div>
          )}

          {erro && <p className="erro" role="alert">{erro}</p>}

          {pagamento && !ehCartao && (
            <div className="card">
              <PagamentoInfo dados={pagamento} />
              <p role="status" className="aguardando">◔ Aguardando a confirmação do pagamento…</p>
            </div>
          )}
          {pagamento && ehCartao && pagamento.status === 'in_process' && (
            <p className="aviso" role="status">Pagamento em análise. Assim que for aprovado, sua reserva será confirmada automaticamente.</p>
          )}

          {(!pagamento || (ehCartao && pagamento.status !== 'in_process')) && (
            <button type="button" className="btn urgente grande" onClick={pagar} disabled={busy}>
              {busy ? 'Processando…' : `Pagar ${moeda(total)}`}
            </button>
          )}
          <p className="nota">O quarto fica reservado para você por 30 minutos enquanto o pagamento é feito.</p>
        </>
      )}
    </div>
  )
}
