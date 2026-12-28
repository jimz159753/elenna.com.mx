import "server-only";
import { colores } from "./catalogo";
import { enviarCorreos, hayCorreo } from "./correo";
import { db } from "./db";
import { urlTienda } from "./mercadopago";
import { precio, sitio } from "./sitio";

export type Pedido = {
  id: string; numero: string; correo: string; nombre: string; apellidos: string; telefono: string;
  calle: string; interior: string; colonia: string; cp: string; ciudad: string; estado_mx: string;
  subtotal: number; envio: number; total: number; pagado: Date;
};
export type Linea = { nombre: string; color: string | null; talla: string | null; precio: number; cantidad: number };

export const escapar = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export const fecha = new Intl.DateTimeFormat("es-MX", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "America/Mexico_City",
});

export const detalle = (l: Linea) =>
  [l.color && (colores[l.color]?.nombre ?? l.color), l.talla && `Talla ${l.talla}`, `${l.cantidad} × ${precio(l.precio)}`]
    .filter(Boolean)
    .join(", ");

export function redactarTicket(p: Pedido, lineas: Linea[]) {
  const enlace = `${urlTienda()}/pedido/${p.id}`;
  const pagado = fecha.format(p.pagado);
  const envio = p.envio ? precio(p.envio) : "Gratis";
  const direccion = [
    `${p.nombre} ${p.apellidos}`,
    p.calle,
    p.interior,
    `${p.colonia}, C.P. ${p.cp}`,
    `${p.ciudad}, ${p.estado_mx}`,
    `Tel. ${p.telefono}`,
  ].filter(Boolean);
  const nota = "Este ticket confirma tu pago; no es una factura fiscal (CFDI).";
  const ayuda = `¿Dudas con tu pedido? Escríbenos por Instagram, ${sitio.instagramUsuario}, con tu número de pedido.`;

  const text = [
    `${sitio.nombre}: gracias por tu compra, ${p.nombre}.`,
    `Pedido ${p.numero}\nPagado el ${pagado}`,
    lineas.map((l) => `${l.nombre} (${detalle(l)}): ${precio(l.precio * l.cantidad)}`).join("\n"),
    `Subtotal: ${precio(p.subtotal)}\nEnvío: ${envio}\nTotal pagado: ${precio(p.total)}`,
    `Enviamos a:\n${direccion.join("\n")}`,
    `Entrega estimada ${sitio.envio.plazo}.`,
    `Ver tu pedido: ${enlace}`,
    `${ayuda}\n${nota}`,
  ].join("\n\n");

  // Los correos se maquetan con tablas y estilos en línea: es lo que entienden Gmail y Outlook.
  const fila = (a: string, b: string, estilo = "") =>
    `<tr><td style="padding:6px 0;${estilo}">${a}</td><td align="right" style="padding:6px 0 6px 16px;white-space:nowrap;vertical-align:top;${estilo}">${b}</td></tr>`;
  const borde = "border-top:1px solid #dedbd3;";
  const tabla = 'width="100%" cellpadding="0" cellspacing="0" role="presentation"';
  const html = `<!doctype html>
<html lang="es-MX"><body style="margin:0;background:#f8f7f4;color:#1b1a16;font-family:Georgia,'Times New Roman',serif;font-size:16px;line-height:1.45">
<table ${tabla}><tr><td align="center" style="padding:32px 12px">
<table ${tabla} style="max-width:560px;background:#ffffff"><tr><td style="padding:36px 28px">
<p style="margin:0 0 32px;text-align:center;font-size:30px;letter-spacing:4px">${sitio.nombre}</p>
<h1 style="margin:0;font-weight:400;font-size:28px;color:#4c4726">Gracias por tu compra, ${escapar(p.nombre)}</h1>
<p style="margin:12px 0 24px;color:#6f6c64">Pedido ${p.numero}<br>Pagado el ${pagado}</p>
<table ${tabla}>
${lineas
  .map((l) =>
    fila(
      `${escapar(l.nombre)}<br><span style="color:#6f6c64;font-size:14px">${escapar(detalle(l))}</span>`,
      precio(l.precio * l.cantidad),
      borde,
    ),
  )
  .join("\n")}
${fila("Subtotal", precio(p.subtotal), borde)}
${fila("Envío", envio)}
${fila("<strong>Total pagado</strong>", `<strong>${precio(p.total)}</strong>`, borde)}
</table>
<h2 style="margin:28px 0 6px;font-weight:400;font-size:20px">Enviamos a</h2>
<p style="margin:0">${direccion.map(escapar).join("<br>")}</p>
<p style="margin:12px 0 0;color:#6f6c64">Entrega estimada ${sitio.envio.plazo}.</p>
<p style="margin:28px 0"><a href="${enlace}" style="display:inline-block;background:#1b1a16;color:#ffffff;padding:14px 26px;text-decoration:none">Ver tu pedido</a></p>
<p style="margin:0;color:#6f6c64;font-size:14px">${ayuda}<br>${nota}</p>
</td></tr></table>
</td></tr></table>
</body></html>`;

  return { to: p.correo, subject: `Tu compra en ${sitio.nombre}, pedido ${p.numero}`, text, html };
}

/** Manda el ticket de un pedido pagado, una sola vez. Si falla lanza el error y queda pendiente. */
export async function enviarTicket(pedidoId: string) {
  if (!hayCorreo()) return;
  const [pedido] = await db()<Pedido[]>`
    select id, numero, correo, nombre, apellidos, telefono, calle, interior, colonia, cp, ciudad, estado_mx,
           subtotal, envio, total, pagado
    from pedidos where id = ${pedidoId} and estado = 'pagado' and ticket_enviado is null`;
  if (!pedido) return;
  const lineas = await db()<Linea[]>`
    select nombre, color, talla, precio, cantidad from pedido_lineas where pedido_id = ${pedidoId} order by id`;
  // La clave evita duplicados si el aviso de pago y la página del pedido llegan a la vez.
  await enviarCorreos([redactarTicket(pedido, lineas)], `ticket-${pedidoId}`);
  await db()`update pedidos set ticket_enviado = now() where id = ${pedidoId}`;
}
