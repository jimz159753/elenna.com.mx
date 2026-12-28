import { InvalidWebhookSignatureError, WebhookSignatureValidator } from "mercadopago";
import { sincronizarPedido } from "@/lib/pedidos";
import { enviarTicket } from "@/lib/ticket";

/** Avisos de Mercado Pago (Webhooks, evento "Order"). */
export async function POST(peticion: Request) {
  // Al pegar la clave en Railway es fácil arrastrar un espacio o un salto de línea.
  const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET?.trim();
  if (!secret) return new Response("Webhook sin configurar", { status: 503 });

  const params = new URL(peticion.url).searchParams;
  const aviso = await peticion.json().catch(() => null);
  const dataId = params.get("data.id") ?? (aviso?.data?.id ? String(aviso.data.id) : null);
  const tipo = params.get("type") ?? aviso?.type;

  const xSignature = peticion.headers.get("x-signature");
  const xRequestId = peticion.headers.get("x-request-id");
  const errorDeFirma = (id: string | null) => {
    try {
      WebhookSignatureValidator.validate({ xSignature, xRequestId, dataId: id, secret });
      return null;
    } catch (e) {
      if (e instanceof InvalidWebhookSignatureError) return e.reason;
      throw e;
    }
  };
  // Mercado Pago firma los ids con letras en minúsculas, aunque en la dirección lleguen en mayúsculas.
  const motivo = errorDeFirma(dataId?.toLowerCase() ?? null) && errorDeFirma(dataId);
  if (motivo) {
    // SignatureMismatch casi siempre significa que MERCADOPAGO_WEBHOOK_SECRET no es la clave de esta aplicación.
    console.warn("Aviso de Mercado Pago rechazado", {
      motivo,
      tipo,
      idEnDireccion: params.has("data.id"),
      conRequestId: Boolean(xRequestId),
      modoReal: aviso?.live_mode,
    });
    return new Response("Firma no válida", { status: 401 });
  }

  if (tipo === "order" && dataId) {
    const pedidoId = await sincronizarPedido(dataId);
    // Si el correo falla, la respuesta es un error y Mercado Pago repite el aviso más tarde.
    if (pedidoId) await enviarTicket(pedidoId);
  }
  return new Response(null, { status: 200 });
}
