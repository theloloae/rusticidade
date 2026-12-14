// Cria a cobrança no Mercado Pago (Pix, crédito, débito ou boleto) para uma reserva.
// As chaves ficam só aqui, nos "secrets" do Supabase; o navegador nunca as vê.
// O VALOR vem sempre do banco (reservas.valor_total), nunca do navegador.
import { createClient } from "npm:@supabase/supabase-js@2";
import { cors, json } from "../_shared/cors.ts";

const MP = "https://api.mercadopago.com";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const db = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

// Mercado Pago espera data com fuso: o Brasil está em -03:00 (sem horário de verão atualmente).
const dataMP = (d: Date) => new Date(d.getTime() - 3 * 3600e3).toISOString().replace("Z", "-03:00");
const soDigitos = (v: unknown) => String(v ?? "").replace(/\D/g, "");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ erro: "Método não permitido." }, 405);

  try {
    // 1) Quem está pagando?
    const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: auth } = await db.auth.getUser(jwt);
    const user = auth?.user;
    if (!user) return json({ erro: "Faça login novamente." }, 401);

    const { reserva_id, metodo, cartao, endereco } = await req.json();
    if (!["pix", "credito", "debito", "boleto"].includes(metodo)) {
      return json({ erro: "Forma de pagamento inválida." }, 400);
    }

    // 2) A reserva é dele e ainda está aguardando pagamento?
    const { data: reserva } = await db
      .from("reservas").select("*, quartos(nome)").eq("id", reserva_id).maybeSingle();
    if (!reserva || reserva.usuario_id !== user.id) return json({ erro: "Reserva não encontrada." }, 404);
    if (reserva.status !== "aguardando_pagamento") {
      return json({ erro: "Esta reserva não está aguardando pagamento." }, 409);
    }
    if (!reserva.expira_em || new Date(reserva.expira_em) <= new Date()) {
      return json({ erro: "O prazo desta reserva acabou. Faça uma nova busca." }, 409);
    }

    // Pix/boleto já gerados para esta reserva: devolve os mesmos dados (evita cobrança duplicada)
    if (["pix", "boleto"].includes(metodo) && reserva.forma_pagamento === metodo && reserva.pagamento_dados) {
      return json({ status: "pending", ...reserva.pagamento_dados });
    }

    const { data: perfil } = await db
      .from("profiles").select("nome_completo, email, cpf").eq("id", user.id).single();
    if (!perfil) return json({ erro: "Perfil não encontrado." }, 400);
    if (!perfil.cpf) return json({ erro: "Cadastre seu CPF no perfil antes de pagar." }, 400);
    const [primeiro, ...resto] = perfil.nome_completo.trim().split(/\s+/);

    // 3) Monta a cobrança
    const agora = Date.now();
    let expira: Date | null = null;
    let idem: string = crypto.randomUUID();
    const pagamento: Record<string, unknown> = {
      transaction_amount: Number(reserva.valor_total),
      description: `Rusticidade Hostel - ${reserva.quartos?.nome ?? "Quarto"}`,
      external_reference: reserva.id,
      notification_url: `${SUPABASE_URL}/functions/v1/webhook-pagamento`,
      payer: {
        email: perfil.email,
        first_name: primeiro,
        last_name: resto.join(" ") || primeiro,
        identification: { type: "CPF", number: perfil.cpf },
      },
    };

    if (metodo === "pix") {
      expira = new Date(agora + 30 * 60e3);
      pagamento.payment_method_id = "pix";
      pagamento.date_of_expiration = dataMP(expira);
      idem = `${reserva.id}-pix`;
    } else if (metodo === "boleto") {
      const e = endereco ?? {};
      const cep = soDigitos(e.cep);
      if (cep.length !== 8 || !e.rua || !e.numero || !e.bairro || !e.cidade || String(e.uf ?? "").length !== 2) {
        return json({ erro: "Preencha o endereço completo para gerar o boleto." }, 400);
      }
      expira = new Date(agora + 3 * 24 * 3600e3);
      pagamento.payment_method_id = "bolbradesco";
      pagamento.date_of_expiration = dataMP(expira);
      (pagamento.payer as Record<string, unknown>).address = {
        zip_code: cep, street_name: e.rua, street_number: String(e.numero),
        neighborhood: e.bairro, city: e.cidade, federal_unit: String(e.uf).toUpperCase(),
      };
      idem = `${reserva.id}-boleto`;
    } else {
      if (!cartao?.token || !cartao?.payment_method_id) {
        return json({ erro: "Dados do cartão incompletos." }, 400);
      }
      pagamento.token = cartao.token;
      pagamento.payment_method_id = cartao.payment_method_id;
      pagamento.installments = metodo === "credito" ? Math.max(1, Number(cartao.installments) || 1) : 1;
      if (cartao.issuer_id) pagamento.issuer_id = Number(cartao.issuer_id);
    }

    // 4) Chama o Mercado Pago
    const resp = await fetch(`${MP}/v1/payments`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${Deno.env.get("MP_ACCESS_TOKEN")}`,
        "Content-Type": "application/json",
        "X-Idempotency-Key": idem,
      },
      body: JSON.stringify(pagamento),
    });
    const p = await resp.json();
    if (!resp.ok) {
      console.error("Mercado Pago recusou:", resp.status, p?.message, JSON.stringify(p?.cause ?? null));
      return json({ erro: p?.message ?? "O Mercado Pago não conseguiu processar a cobrança." }, 502);
    }

    // 5) Guarda o que a tela precisa para mostrar (QR Code, boleto...)
    const dados: Record<string, unknown> = { metodo, mp_status: p.status, mp_detalhe: p.status_detail };
    if (metodo === "pix") {
      const t = p.point_of_interaction?.transaction_data;
      dados.pix = { copia_cola: t?.qr_code, qr_base64: t?.qr_code_base64, expira_em: expira!.toISOString() };
    }
    if (metodo === "boleto") {
      dados.boleto = {
        codigo: p.barcode?.content ?? p.transaction_details?.digitable_line ?? null,
        pdf: p.transaction_details?.external_resource_url ?? null,
        vencimento: expira!.toISOString(),
      };
    }

    const aprovado = p.status === "approved";
    // O quarto continua travado um pouco além do vencimento do Pix/boleto (o webhook pode demorar)
    const novoPrazo = expira ? new Date(expira.getTime() + 5 * 60e3) : new Date(agora + 30 * 60e3);

    const { error: erroUpd } = await db.from("reservas").update({
      forma_pagamento: metodo,
      transacao_id: String(p.id),
      pagamento_dados: dados,
      status: aprovado ? "confirmada" : "aguardando_pagamento",
      expira_em: aprovado ? null : novoPrazo.toISOString(),
    }).eq("id", reserva.id);
    if (erroUpd) {
      console.error("Falha ao salvar a reserva:", erroUpd.message);
      return json({ erro: "O pagamento foi criado, mas não conseguimos atualizar a reserva. Fale com o hostel." }, 500);
    }

    return json({ status: p.status, detalhe: p.status_detail, ...dados });
  } catch (e) {
    console.error("Erro inesperado:", e instanceof Error ? e.message : e);
    return json({ erro: "Erro inesperado ao processar o pagamento." }, 500);
  }
});
