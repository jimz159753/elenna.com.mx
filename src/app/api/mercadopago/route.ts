import { InvalidWebhookSignatureError, WebhookSignatureValidator } from "mercadopago";
import { sincronizarPedido } from "@/lib/pedidos";
import { enviarTicket } from "@/lib/ticket";

/** Avisos de Mercado Pago (Webhooks, evento "Order"). */
export async function POST(peticion: Request) {
  const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
  if (!secret) return new Response("Webhook sin configurar", { status: 503 });

  const params = new URL(peticion.url).searchParams;
  const dataId = params.get("data.id");
  const firmaValida = (id: string | null) => {
    try {
      WebhookSignatureValidator.validate({
        xSignature: peticion.headers.get("x-signature"),
        xRequestId: peticion.headers.get("x-request-id"),
        dataId: id,
        secret,
      });
      return true;
    } catch (e) {
      if (e instanceof InvalidWebhookSignatureError) return false;
      throw e;
    }
  };
  // Mercado Pago firma los ids con letras en minúsculas, aunque en la dirección lleguen en mayúsculas.
  if (!firmaValida(dataId?.toLowerCase() ?? null) && !firmaValida(dataId))
    return new Response("Firma no válida", { status: 401 });

  if (params.get("type") === "order" && dataId) {
    const pedidoId = await sincronizarPedido(dataId);
    // Si el correo falla, la respuesta es un error y Mercado Pago repite el aviso más tarde.
    if (pedidoId) await enviarTicket(pedidoId);
  }
  return new Response(null, { status: 200 });
}
