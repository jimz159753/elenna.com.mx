import "server-only";
import { enviarCorreos, hayCorreo } from "./correo";
import { db } from "./db";
import { urlTienda } from "./mercadopago";
import { precio, sitio } from "./sitio";
import { detalle, enviarTicket, escapar, fecha, type Linea, type Pedido } from "./ticket";

type Venta = Pedido & { prueba: boolean; sin_existencias: boolean };

const destinatario = () => process.env.CORREO_VENTAS?.trim();

export function redactarAvisoVenta(p: Venta, lineas: Linea[], to: string) {
  const enlace = `${urlTienda()}/admin/pedidos${p.prueba ? "?pruebas=si" : ""}`;
  const parrafos = [
    `${p.prueba ? "Venta de prueba" : "Vendiste"} ${precio(p.total)} en la tienda en línea.`,
    `Pedido ${p.numero}\nPagado el ${fecha.format(p.pagado)}`,
    ...(p.sin_existencias
      ? ["ATENCIÓN: se pagó cuando ya no quedaban piezas suficientes en el inventario. Revisa si puedes surtirlo antes de enviarlo."]
      : []),
    lineas.map((l) => `${l.nombre} (${detalle(l)}): ${precio(l.precio * l.cantidad)}`).join("\n"),
    `Envío: ${p.envio ? precio(p.envio) : "Gratis"}\nTotal pagado: ${precio(p.total)}`,
    [
      "Enviar a:",
      `${p.nombre} ${p.apellidos}`,
      p.calle,
      p.interior,
      `${p.colonia}, C.P. ${p.cp}`,
      `${p.ciudad}, ${p.estado_mx}`,
      `Tel. ${p.telefono}`,
      p.correo,
    ]
      .filter(Boolean)
      .join("\n"),
  ];
  const html = `<!doctype html>
<html lang="es-MX"><body style="margin:0;padding:24px 16px;color:#1b1a16;font-family:Arial,sans-serif;font-size:16px;line-height:1.5">
${parrafos.map((t) => `<p style="margin:0 0 18px">${escapar(t).replaceAll("\n", "<br>")}</p>`).join("\n")}
<p style="margin:0"><a href="${enlace}" style="display:inline-block;background:#1b1a16;color:#ffffff;padding:12px 22px;text-decoration:none">Ver pedidos</a></p>
</body></html>`;
  const asunto = `${p.prueba ? "Prueba: venta" : "Vendiste"} ${precio(p.total)}, pedido ${p.numero}`;
  return {
    to,
    subject: `${p.sin_existencias ? "Faltan piezas. " : ""}${asunto} de ${sitio.nombre}`,
    text: [...parrafos, `Ver pedidos: ${enlace}`].join("\n\n"),
    html,
  };
}

/** Avisa a la tienda de una venta en línea, una sola vez. Si falla lanza el error y queda pendiente. */
export async function enviarAvisoVenta(pedidoId: string) {
  const to = destinatario();
  if (!hayCorreo() || !to) return;
  const [venta] = await db()<Venta[]>`
    select id, numero, correo, nombre, apellidos, telefono, calle, interior, colonia, cp, ciudad, estado_mx,
           subtotal, envio, total, pagado, sin_existencias, coalesce(mp_order_id like 'ORDTST%', false) as prueba
    from pedidos where id = ${pedidoId} and estado = 'pagado' and venta_avisada is null`;
  if (!venta) return;
  const lineas = await db()<Linea[]>`
    select nombre, color, talla, precio, cantidad from pedido_lineas where pedido_id = ${pedidoId} order by id`;
  await enviarCorreos([redactarAvisoVenta(venta, lineas, to)], `venta-${pedidoId}`);
  await db()`update pedidos set venta_avisada = now() where id = ${pedidoId}`;
}

/** Correos de un pedido pagado: el ticket del cliente y el aviso a la tienda. Si uno falla, el otro sale igual. */
export async function enviarCorreosDePago(pedidoId: string) {
  const envios = await Promise.allSettled([enviarTicket(pedidoId), enviarAvisoVenta(pedidoId)]);
  const errores = envios.flatMap((e) => (e.status === "rejected" ? [e.reason] : []));
  if (errores.length) throw new AggregateError(errores, `Correos sin enviar del pedido ${pedidoId}: ${errores.join("; ")}`);
}
