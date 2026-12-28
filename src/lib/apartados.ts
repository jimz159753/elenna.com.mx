import "server-only";
import { db } from "./db";

/** Minutos que se aparta una pieza mientras el cliente paga con tarjeta. */
export const MINUTOS_APARTADO = 30;

/** Cookie con el último pedido de este navegador: su propio apartado no debe mostrarle la pieza agotada. */
export const COOKIE_PEDIDO = "elenna-pedido";

export const esIdPedido = (id: unknown): id is string =>
  typeof id === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id);

/**
 * SQL: piezas apartadas del producto `p` de la consulta donde se use. El apartado vence solo, por la hora.
 * `propio` es un pedido que no se cuenta, salvo que su pago ya esté en curso.
 */
export const apartadas = (propio: string | null = null) => db()`
  (select coalesce(sum(l.cantidad), 0)::int
   from pedido_lineas l join pedidos a on a.id = l.pedido_id
   where l.producto_id = p.id and a.estado in ('pendiente', 'fallido') and a.apartado_hasta > now()
     and (a.pago_en_curso or a.id is distinct from ${propio}::uuid))`;

/** SQL: piezas del producto `p` que se pueden vender ahora; null = sin límite (`greatest` ignora los nulos). */
export const disponibles = (propio: string | null = null) => db()`
  case when p.existencias is not null then greatest(p.existencias - ${apartadas(propio)}, 0) end`;
