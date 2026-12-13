// Recebe o aviso do Mercado Pago e confirma/cancela a reserva.
// Segurança: (1) confere a assinatura x-signature; (2) NÃO confia no corpo do aviso:
// consulta o pagamento direto na API do Mercado Pago antes de mudar qualquer coisa.
import { createClient } from "npm:@supabase/supabase-js@2";

const MP = "https://api.mercadopago.com";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

async function assinaturaValida(req: Request, dataId: string): Promise<boolean> {
  const segredo = Deno.env.get("MP_WEBHOOK_SECRET");
  if (!segredo) return false; // sem segredo configurado, recusa tudo
  const partes = Object.fromEntries(
    (req.headers.get("x-signature") ?? "").split(",").map((s) => s.trim().split("=", 2)),
  );
  const { ts, v1 } = partes as { ts?: string; v1?: string };
  if (!ts || !v1) return false;
  const manifest = `id:${dataId.toLowerCase()};request-id:${req.headers.get("x-request-id") ?? ""};ts:${ts};`;
  const chave = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(segredo), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const esperado = hex(await crypto.subtle.sign("HMAC", chave, new TextEncoder().encode(manifest)));
  if (esperado.length !== v1.length) return false;
  let diff = 0;
  for (let i = 0; i < esperado.length; i++) diff |= esperado.charCodeAt(i) ^ v1.charCodeAt(i);
  return diff === 0;
}

const FORMA: Record<string, string> = {
  bank_transfer: "pix", ticket: "boleto", credit_card: "credito", debit_card: "debito",
};

Deno.serve(async (req) => {
  const ok = () => new Response("ok", { status: 200 });
  try {
    const url = new URL(req.url);
    const dataId = url.searchParams.get("data.id") ?? "";
    const tipo = url.searchParams.get("type") ?? url.searchParams.get("topic");
    if (!dataId) return ok();

    if (!(await assinaturaValida(req, dataId))) {
      console.warn("Assinatura inválida no webhook.");
      return new Response("assinatura inválida", { status: 401 });
    }
    if (tipo !== "payment") return ok();

    // Consulta o pagamento na fonte
    const r = await fetch(`${MP}/v1/payments/${encodeURIComponent(dataId)}`, {
      headers: { Authorization: `Bearer ${Deno.env.get("MP_ACCESS_TOKEN")}` },
    });
    if (!r.ok) return ok(); // ex.: notificação de teste com id inexistente
    const p = await r.json();

    const reservaId = p.external_reference;
    if (!reservaId) return ok();
    const { data: reserva } = await db.from("reservas").select("*").eq("id", reservaId).maybeSingle();
    if (!reserva) return ok();
    const idPagamento = String(p.id);

    if (p.status === "approved") {
      if (reserva.status === "confirmada") return ok();
      // Só reativa se estava pendente, ou se foi cancelada apenas por vencer o prazo
      const podeConfirmar = reserva.status === "aguardando_pagamento" ||
        (reserva.status === "cancelada" && reserva.observacao === "expirada");
      if (!podeConfirmar) return ok();
      if (Number(p.transaction_amount) + 0.001 < Number(reserva.valor_total)) {
        console.error("Valor pago menor que o da reserva:", reservaId);
        return ok();
      }
      const { error } = await db.from("reservas").update({
        status: "confirmada",
        expira_em: null,
        observacao: null,
        transacao_id: idPagamento,
        forma_pagamento: FORMA[p.payment_type_id] ?? reserva.forma_pagamento,
      }).eq("id", reservaId);
      if (error?.code === "23P01") {
        // Pagou depois do prazo e as datas já foram ocupadas por outra pessoa
        await db.from("reservas").update({
          observacao: `CONFLITO: pagamento ${idPagamento} aprovado, mas as datas foram ocupadas. Reembolsar.`,
        }).eq("id", reservaId);
        console.error("Conflito de datas ao confirmar", reservaId);
      } else if (error) {
        console.error("Erro ao confirmar:", error.message);
        return new Response("erro", { status: 500 }); // o Mercado Pago tenta de novo
      }
    } else if (["cancelled", "expired"].includes(p.status)) {
      if (reserva.status === "aguardando_pagamento" && reserva.transacao_id === idPagamento) {
        await db.from("reservas").update({
          status: "cancelada", expira_em: null, observacao: `pagamento ${p.status}`,
        }).eq("id", reservaId);
      }
    } else if (["refunded", "charged_back"].includes(p.status)) {
      if (reserva.status === "confirmada" && reserva.transacao_id === idPagamento) {
        await db.from("reservas").update({
          status: "cancelada", observacao: p.status === "refunded" ? "estornado" : "chargeback",
        }).eq("id", reservaId);
      }
    }
    return ok();
  } catch (e) {
    console.error("Erro no webhook:", e instanceof Error ? e.message : e);
    return new Response("erro", { status: 500 });
  }
});
