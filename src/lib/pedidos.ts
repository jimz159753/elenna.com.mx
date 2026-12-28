import "server-only";
import type { OrderResponse } from "mercadopago/dist/clients/order/commonTypes";
import { MINUTOS_APARTADO } from "./apartados";
import { db } from "./db";
import { importe, ordenes } from "./mercadopago";

export type EstadoPago = "pendiente" | "pagado" | "fallido" | "cancelado" | "reembolsado";

/** Traduce el estado de la orden de Mercado Pago al del pedido. */
function traducir(estado: string | undefined): EstadoPago {
  switch (estado) {
    case "processed":
      return "pagado";
    case "failed":
      return "fallido";
    case "canceled":
    case "expired":
      return "cancelado";
    case "refunded":
    case "charged_back":
      return "reembolsado";
    default:
      return "pendiente";
  }
}

const HORA = 3_600_000;
const MEDIOS_LENTOS = ["ticket", "bank_transfer", "atm"];

/**
 * Hasta cuándo apartar las piezas si el pago ya está en curso: el cliente tiene su ficha de efectivo o sus datos de
 * transferencia, o Mercado Pago está revisando el pago. Devuelve null si todavía no hay ninguno.
 */
function finPagoEnCurso(orden: OrderResponse) {
  const pago = orden.transactions?.payments?.find((p) => ["action_required", "processing", "pending"].includes(p.status ?? ""));
  if (!pago && orden.status !== "processing" && orden.status !== "action_required") return null;
  const ahora = Date.now();
  const vence = Date.parse(pago?.date_of_expiration ?? "");
  // Dos horas de margen: un pago en efectivo hecho al final tarda en reflejarse.
  if (vence > ahora) return new Date(Math.min(vence + 2 * HORA, ahora + 7 * 24 * HORA));
  const lento = pago?.status !== "action_required" || MEDIOS_LENTOS.includes(pago.payment_method?.type ?? "");
  // Una tarjeta en espera del cliente (por ejemplo, la verificación de su banco) se resuelve en minutos.
  return new Date(ahora + (lento ? 72 : 1) * HORA);
}

export type PedidoSincronizado = { id: string; estado: EstadoPago; enCurso: boolean };

/**
 * Consulta la orden en Mercado Pago y actualiza el pedido. Se puede llamar varias veces:
 * las existencias solo se descuentan la primera vez que el pedido pasa a pagado.
 * Mientras no se paga, mantiene apartadas las piezas. Devuelve el pedido, o null si la orden no es de la tienda.
 */
export async function sincronizarPedido(ordenId: string): Promise<PedidoSincronizado | null> {
  // Órdenes de otros canales de la misma cuenta (terminal, links de pago) y avisos de prueba: no son de la tienda.
  const [propio] = await db()`select 1 from pedidos where mp_order_id = ${ordenId}`;
  if (!propio) return null;

  const orden = await ordenes().get({ id: ordenId });
  const estado = traducir(orden.status);
  const detalle = [orden.status, orden.status_detail].filter(Boolean).join(":");

  const vence = estado === "pendiente" ? finPagoEnCurso(orden) : null;

  return db().begin(async (tx) => {
    const [pedido] = await tx<{ id: string; estado: EstadoPago; total: number }[]>`
      select id, estado, total from pedidos where mp_order_id = ${ordenId} for update`;
    if (!pedido) return null;
    if (orden.external_reference !== pedido.id || Number(orden.total_amount).toFixed(2) !== importe(pedido.total))
      throw new Error(`La orden ${ordenId} no coincide con el pedido ${pedido.id}`);

    // Un aviso atrasado no puede deshacer un pago ni un reembolso, ni volver a apartar lo que ya se soltó.
    const retrocede =
      pedido.estado === "reembolsado" ||
      (pedido.estado === "pagado" && estado !== "pagado" && estado !== "reembolsado") ||
      (pedido.estado === "cancelado" && (estado === "fallido" || (estado === "pendiente" && !vence)));
    if (retrocede) return { id: pedido.id, estado: pedido.estado, enCurso: false };

    await tx`
      update pedidos set estado = ${estado}, mp_estado = ${detalle},
        pagado = case when ${estado} = 'pagado' then coalesce(pagado, now()) else pagado end,
        pago_en_curso = ${vence !== null},
        apartado_hasta = case
          when ${estado} not in ('pendiente', 'fallido') then null
          -- Tras un rechazo todavía puede reintentar en la misma página de pago.
          else coalesce(${vence}::timestamptz, creado + make_interval(mins => ${MINUTOS_APARTADO})) end
      where id = ${pedido.id}`;
    if (estado === "pagado" && pedido.estado !== "pagado") {
      // Mismo orden que al apartar, para que dos compras no se bloqueen entre sí.
      const faltantes = await tx`
        with bloqueados as (
          select id, existencias from productos
          where id in (select producto_id from pedido_lineas where pedido_id = ${pedido.id}) order by id for update)
        select 1 from bloqueados b
        where b.existencias < (select sum(cantidad) from pedido_lineas where pedido_id = ${pedido.id} and producto_id = b.id)`;
      if (faltantes.length) await tx`update pedidos set sin_existencias = true where id = ${pedido.id}`;
      await tx`
        update productos p set existencias = greatest(p.existencias - l.cantidad, 0)
        from (select producto_id, sum(cantidad)::int as cantidad from pedido_lineas where pedido_id = ${pedido.id} group by producto_id) l
        where p.id = l.producto_id and p.existencias is not null`;
    }
    return { id: pedido.id, estado, enCurso: vence !== null };
  });
}

/**
 * Cancela en Mercado Pago un pedido sin pagar y suelta sus piezas. Devuelve false si ya no se puede,
 * porque está pagado o su pago está en curso.
 */
export async function cerrarPedido(id: string, ordenId: string | null) {
  if (ordenId) {
    const vivo = async () => {
      const p = await sincronizarPedido(ordenId);
      return p !== null && (p.enCurso || p.estado === "pagado" || p.estado === "reembolsado");
    };
    try {
      if (await vivo()) return false;
      await ordenes().cancel({ id: ordenId });
    } catch (e) {
      // Pudo pagarse justo ahora. Si no, la orden ya estaba cerrada (rechazada, vencida o borrada).
      console.warn(`No se canceló la orden ${ordenId}`, e);
      if (await vivo().catch(() => false)) return false;
    }
  }
  await db()`
    update pedidos set estado = 'cancelado', apartado_hasta = null, pago_en_curso = false
    where id = ${id} and estado in ('pendiente', 'fallido')`;
  return true;
}
