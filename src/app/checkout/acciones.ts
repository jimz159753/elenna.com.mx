"use server";

import type { Producto } from "@/lib/catalogo";
import { db, hayBaseDeDatos } from "@/lib/db";
import { hayCobro, importe, ordenes, urlTienda } from "@/lib/mercadopago";
import { obtenerProductos } from "@/lib/productos";
import { calcularEnvio, sitio } from "@/lib/sitio";
import { CAMPOS, ESTADOS, type EstadoPedido } from "./campos";

const MAX_LINEAS = 50;
const MAX_POR_LINEA = 10;

type Linea = { producto: Producto; talla: string | null; cantidad: number };

/** Relee cada producto en el servidor; nunca confía en los precios del navegador. */
async function leerLineas(json: FormDataEntryValue | null): Promise<Linea[] | null> {
  let datos: unknown;
  try {
    datos = JSON.parse(String(json));
  } catch {
    return null;
  }
  if (!Array.isArray(datos) || !datos.length || datos.length > MAX_LINEAS) return null;
  const productos = await obtenerProductos();
  const lineas: Linea[] = [];
  for (const d of datos as Record<string, unknown>[]) {
    const producto = productos.find((p) => p.slug === d?.slug);
    const cantidad = Number(d?.cantidad);
    if (!producto || producto.agotado) return null;
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > MAX_POR_LINEA) return null;
    const talla = producto.tallas ? String(d.talla) : null;
    if (producto.tallas ? !producto.tallas.includes(talla!) : d.talla !== null) return null;
    lineas.push({ producto, talla, cantidad });
  }
  return lineas;
}

/** Guarda el pedido como pendiente y crea la orden en Mercado Pago. Devuelve la página de pago. */
async function iniciarPago(valores: Record<string, string>, lineas: Linea[], subtotal: number) {
  const envio = calcularEnvio(subtotal);
  const total = subtotal + envio;
  const id = await db().begin(async (tx) => {
    for (const l of lineas) {
      const pedidas = lineas.filter((x) => x.producto.slug === l.producto.slug).reduce((n, x) => n + x.cantidad, 0);
      const [p] = await tx<
        { existencias: number | null }[]
      >`select existencias from productos where slug = ${l.producto.slug}`;
      if (p.existencias !== null && p.existencias < pedidas) return null;
    }
    const [pedido] = await tx<{ id: string }[]>`
      insert into pedidos (correo, nombre, apellidos, telefono, calle, interior, colonia, cp, ciudad, estado_mx, subtotal, envio, total)
      values (${valores.correo}, ${valores.nombre}, ${valores.apellidos}, ${valores.telefono}, ${valores.calle}, ${valores.interior},
              ${valores.colonia}, ${valores.cp}, ${valores.ciudad}, ${valores.estado}, ${subtotal}, ${envio}, ${total})
      returning id`;
    for (const { producto: p, talla, cantidad } of lineas)
      await tx`
        insert into pedido_lineas (pedido_id, producto_id, nombre, color, talla, precio, cantidad)
        select ${pedido.id}, id, ${p.nombre}, ${p.color}, ${talla}, ${p.precio}, ${cantidad} from productos where slug = ${p.slug}`;
    return pedido.id;
  });
  if (!id) return null;

  // La tienda no tiene cuentas: cuenta como registro el primer pedido hecho con ese correo, que puede ser este.
  const [{ registro }] = await db()<{ registro: Date }[]>`
    select min(creado) as registro from pedidos where lower(correo) = lower(${valores.correo})`;

  const regreso = `${urlTienda()}/pedido/${id}`;
  const orden = await ordenes().create({
    body: {
      type: "online",
      processing_mode: "manual",
      capture_mode: "automatic_async",
      external_reference: id,
      total_amount: importe(total),
      description: `Compra en ${sitio.nombre}`,
      payer: { email: valores.correo, first_name: valores.nombre, last_name: valores.apellidos },
      items: [
        ...lineas.map(({ producto: p, talla, cantidad }) => ({
          title: [p.nombre, p.color, talla && `talla ${talla}`].filter(Boolean).join(", "),
          unit_price: importe(p.precio),
          quantity: cantidad,
          category_id: "fashion",
        })),
        ...(envio ? [{ title: "Envío", unit_price: importe(envio), quantity: 1, category_id: "others" }] : []),
      ],
      additional_info: { "payer.registration_date": registro.toISOString() },
      config: {
        // Nombre que ve el cliente en el estado de cuenta de su tarjeta.
        statement_descriptor: sitio.nombre,
        online: { success_url: regreso, pending_url: regreso, failure_url: regreso, auto_return: "approved" },
      },
    },
    requestOptions: { idempotencyKey: id },
  });
  if (!orden.id || !orden.checkout_url) throw new Error("Mercado Pago no devolvió la página de pago");
  await db()`update pedidos set mp_order_id = ${orden.id} where id = ${id}`;
  return orden.checkout_url;
}

export async function crearPedido(_previo: EstadoPedido, form: FormData): Promise<EstadoPedido> {
  const valores: Record<string, string> = {};
  const errores: Record<string, string> = {};
  for (const c of CAMPOS) {
    const v = String(form.get(c.id) ?? "")
      .trim()
      .slice(0, 200);
    valores[c.id] = v;
    if (!v && !c.opcional) errores[c.id] = "Completa este campo.";
  }
  if (valores.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valores.correo)) errores.correo = "Revisa el correo.";
  if (valores.telefono && valores.telefono.replace(/\D/g, "").length < 10) errores.telefono = "Escribe los 10 dígitos.";
  if (valores.cp && !/^\d{5}$/.test(valores.cp)) errores.cp = "El código postal tiene 5 dígitos.";
  if (valores.estado && !ESTADOS.includes(valores.estado)) errores.estado = "Elige un estado de la lista.";
  if (Object.keys(errores).length) return { tipo: "error", errores, valores };

  const error = (general: string): EstadoPedido => ({ tipo: "error", errores: {}, valores, general });
  const lineas = await leerLineas(form.get("lineas"));
  if (!lineas) return error("Algo en tu bolsa ya no está disponible. Revísala e inténtalo de nuevo.");

  const subtotal = lineas.reduce((n, l) => n + l.producto.precio * l.cantidad, 0);
  const total = subtotal + calcularEnvio(subtotal);
  if (Number(form.get("total")) !== total)
    return error("Cambió el precio de algo en tu bolsa. Recarga la página para ver el total actualizado.");

  // Sin credenciales de Mercado Pago la tienda está en modo de prueba: no cobra ni guarda nada.
  if (!hayCobro() || !hayBaseDeDatos()) return { tipo: "prueba", total };

  try {
    const url = await iniciarPago(valores, lineas, subtotal);
    return url ? { tipo: "pagar", url } : error("Ya no quedan suficientes piezas de algo en tu bolsa.");
  } catch (e) {
    console.error("No se pudo iniciar el pago", e);
    return error("No pudimos abrir el pago. Inténtalo de nuevo en unos minutos; no se hizo ningún cobro.");
  }
}
