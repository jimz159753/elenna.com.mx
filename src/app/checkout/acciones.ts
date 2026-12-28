"use server";

import { cookies } from "next/headers";
import { apartadas, COOKIE_PEDIDO, esIdPedido, MINUTOS_APARTADO } from "@/lib/apartados";
import type { Producto } from "@/lib/catalogo";
import { db, hayBaseDeDatos } from "@/lib/db";
import { dentroDelLimite } from "@/lib/limite";
import { hayCobro, importe, ordenes, urlTienda } from "@/lib/mercadopago";
import { cerrarPedido } from "@/lib/pedidos";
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

/**
 * Pedidos sin pagar cuyo apartado ya venció y que, si se pagaran, le quitarían las piezas a `pedidoId`.
 * Su página de pago puede seguir abierta.
 */
const rivales = (pedidoId: string) => db()<{ id: string; mp_order_id: string | null }[]>`
  select distinct r.id, r.mp_order_id, r.creado
  from pedido_lineas mia
  join productos p on p.id = mia.producto_id
  join pedido_lineas suya on suya.producto_id = p.id
  join pedidos r on r.id = suya.pedido_id
  where mia.pedido_id = ${pedidoId} and r.id <> ${pedidoId} and p.existencias is not null
    and r.estado in ('pendiente', 'fallido') and (r.apartado_hasta is null or r.apartado_hasta <= now())
    and p.existencias - ${apartadas()} < suya.cantidad
  order by r.creado desc limit 20`;

/** Comprueba que las piezas de `pedidoId` siguen alcanzando junto con lo apartado por los demás. */
async function alcanzan(pedidoId: string) {
  const [falta] = await db()`
    select 1 from productos p
    where p.id in (select producto_id from pedido_lineas where pedido_id = ${pedidoId})
      and p.existencias < ${apartadas()} limit 1`;
  return !falta;
}

/** Aparta las piezas, guarda el pedido como pendiente y crea la orden en Mercado Pago. Devuelve la página de pago. */
async function iniciarPago(valores: Record<string, string>, lineas: Linea[], subtotal: number) {
  const envio = calcularEnvio(subtotal);
  const total = subtotal + envio;

  // Si vuelve a empezar, su intento anterior no debe quitarle la pieza ni poder pagarse aparte.
  const galletas = await cookies();
  const anterior = galletas.get(COOKIE_PEDIDO)?.value;
  if (esIdPedido(anterior)) {
    const [p] = await db()<{ mp_order_id: string | null }[]>`
      select mp_order_id from pedidos where id = ${anterior} and estado in ('pendiente', 'fallido')`;
    if (p) await cerrarPedido(anterior, p.mp_order_id);
  }

  const slugs = [...new Set(lineas.map((l) => l.producto.slug))];
  const id = await db().begin(async (tx) => {
    // El bloqueo pone en fila a quienes compran la misma pieza; lo apartado se cuenta después de obtenerlo.
    await tx`select 1 from productos where slug = any(${slugs}) order by id for update`;
    const libres = await tx<{ slug: string; libres: number | null }[]>`
      select p.slug, p.existencias - ${apartadas()} as libres from productos p where p.slug = any(${slugs})`;
    for (const p of libres) {
      const pedidas = lineas.filter((l) => l.producto.slug === p.slug).reduce((n, l) => n + l.cantidad, 0);
      if (p.libres !== null && p.libres < pedidas) return null;
    }
    const [pedido] = await tx<{ id: string }[]>`
      insert into pedidos (correo, nombre, apellidos, telefono, calle, interior, colonia, cp, ciudad, estado_mx, subtotal, envio, total, apartado_hasta)
      values (${valores.correo}, ${valores.nombre}, ${valores.apellidos}, ${valores.telefono}, ${valores.calle}, ${valores.interior},
              ${valores.colonia}, ${valores.cp}, ${valores.ciudad}, ${valores.estado}, ${subtotal}, ${envio}, ${total},
              now() + make_interval(mins => ${MINUTOS_APARTADO}))
      returning id`;
    for (const { producto: p, talla, cantidad } of lineas)
      await tx`
        insert into pedido_lineas (pedido_id, producto_id, nombre, color, talla, precio, cantidad)
        select ${pedido.id}, id, ${p.nombre}, ${p.color}, ${talla}, ${p.precio}, ${cantidad} from productos where slug = ${p.slug}`;
    return pedido.id;
  });
  if (!id) return null;
  try {
    const abiertos = await rivales(id);
    if (abiertos.length) {
      await Promise.all(abiertos.map((r) => cerrarPedido(r.id, r.mp_order_id)));
      if (!(await alcanzan(id))) {
        await cerrarPedido(id, null);
        return null;
      }
    }
    const url = await crearOrden(id, valores, lineas, envio, total);
    galletas.set(COOKIE_PEDIDO, id, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: MINUTOS_APARTADO * 60,
    });
    return url;
  } catch (e) {
    await cerrarPedido(id, null).catch(() => {});
    throw e;
  }
}

async function crearOrden(id: string, valores: Record<string, string>, lineas: Linea[], envio: number, total: number) {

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

  // Cada intento aparta piezas: el límite evita que alguien vacíe la tienda sin comprar.
  if (!(await dentroDelLimite("pagar", 20, 15))) return error("Hiciste muchos intentos seguidos. Espera 15 minutos.");

  try {
    const url = await iniciarPago(valores, lineas, subtotal);
    return url ? { tipo: "pagar", url } : error("Ya no quedan suficientes piezas de algo en tu bolsa, o alguien más las está pagando. Inténtalo más tarde.");
  } catch (e) {
    console.error("No se pudo iniciar el pago", e);
    return error("No pudimos abrir el pago. Inténtalo de nuevo en unos minutos; no se hizo ningún cobro.");
  }
}
