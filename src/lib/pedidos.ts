import "server-only";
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

/**
 * Consulta la orden en Mercado Pago y actualiza el pedido. Se puede llamar varias veces:
 * las existencias solo se descuentan la primera vez que el pedido pasa a pagado.
 * Devuelve el id del pedido, o null si la orden no es de la tienda.
 */
export async function sincronizarPedido(ordenId: string) {
  // Órdenes de otros canales de la misma cuenta (terminal, links de pago) y avisos de prueba: no son de la tienda.
  const [propio] = await db()`select 1 from pedidos where mp_order_id = ${ordenId}`;
  if (!propio) return null;

  const orden = await ordenes().get({ id: ordenId });
  const estado = traducir(orden.status);
  const detalle = [orden.status, orden.status_detail].filter(Boolean).join(":");

  return db().begin(async (tx) => {
    const [pedido] = await tx<{ id: string; estado: EstadoPago; total: number }[]>`
      select id, estado, total from pedidos where mp_order_id = ${ordenId} for update`;
    if (!pedido) return null;
    if (orden.external_reference !== pedido.id || Number(orden.total_amount).toFixed(2) !== importe(pedido.total))
      throw new Error(`La orden ${ordenId} no coincide con el pedido ${pedido.id}`);

    // Un aviso atrasado no puede deshacer un pago ni un reembolso.
    const retrocede =
      pedido.estado === "reembolsado" || (pedido.estado === "pagado" && estado !== "pagado" && estado !== "reembolsado");
    if (retrocede) return pedido.id;

    await tx`
      update pedidos set estado = ${estado}, mp_estado = ${detalle},
        pagado = case when ${estado} = 'pagado' then coalesce(pagado, now()) else pagado end
      where id = ${pedido.id}`;
    if (estado === "pagado" && pedido.estado !== "pagado")
      await tx`
        update productos p set existencias = greatest(p.existencias - l.cantidad, 0)
        from (select producto_id, sum(cantidad)::int as cantidad from pedido_lineas where pedido_id = ${pedido.id} group by producto_id) l
        where p.id = l.producto_id and p.existencias is not null`;
    return pedido.id;
  });
}
