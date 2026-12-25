import { InvalidWebhookSignatureError, WebhookSignatureValidator } from "mercadopago";
import { sincronizarPedido } from "@/lib/pedidos";

/** Avisos de Mercado Pago (Webhooks, evento "Order"). */
export async function POST(peticion: Request) {
  const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
  if (!secret) return new Response("Webhook sin configurar", { status: 503 });

  const params = new URL(peticion.url).searchParams;
  const dataId = params.get("data.id");
  try {
    WebhookSignatureValidator.validate({
      xSignature: peticion.headers.get("x-signature"),
      xRequestId: peticion.headers.get("x-request-id"),
      dataId,
      secret,
    });
  } catch (e) {
    if (e instanceof InvalidWebhookSignatureError) return new Response("Firma no válida", { status: 401 });
    throw e;
  }

  if (params.get("type") === "order" && dataId) await sincronizarPedido(dataId);
  return new Response(null, { status: 200 });
}
