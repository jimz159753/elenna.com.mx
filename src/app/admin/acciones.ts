"use server";

import { refresh } from "next/cache";
import { abrirSesion, cerrarSesion, claveCorrecta, esAdmin } from "@/lib/admin";
import { apartadas } from "@/lib/apartados";
import { enviarCorreosPendientes } from "@/lib/avisos";
import { colores, tipos, type Coleccion } from "@/lib/catalogo";
import { db } from "@/lib/db";
import { esEntrega } from "@/lib/entregas";
import { dentroDelLimite } from "@/lib/limite";

export type Resultado = { ok: boolean; mensaje: string } | null;

const error = (mensaje: string): Resultado => ({ ok: false, mensaje });
const SESION_VENCIDA = "Tu sesión terminó. Recarga la página y vuelve a entrar.";

export async function entrar(_previo: Resultado, form: FormData): Promise<Resultado> {
  if (!(await dentroDelLimite("entrar", 10, 15))) return error("Demasiados intentos. Espera 15 minutos.");
  if (!claveCorrecta(String(form.get("clave") ?? ""))) return error("La clave no es correcta.");
  await abrirSesion();
  refresh();
  return null;
}

export async function salir() {
  await cerrarSesion();
  refresh();
}

const aSlug = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** "1,231.65" → 123165. Devuelve null si no es un importe. */
function aCentavos(texto: string) {
  const limpio = texto.replace(/[$,\s]/g, "");
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(limpio)) return null;
  return Math.round(Number(limpio) * 100) || null;
}

/** Vacío = sin límite (null); undefined si no es un entero válido. */
const aExistencias = (texto: string) => (texto === "" ? null : /^\d{1,6}$/.test(texto) ? Number(texto) : undefined);

/** Crea o actualiza un producto. La cantidad solo se toma al crearlo; después se cambia en Inventario. */
export async function guardarProducto(_previo: Resultado, form: FormData): Promise<Resultado> {
  if (!(await esAdmin())) return error(SESION_VENCIDA);
  const texto = (campo: string, largo = 200) =>
    String(form.get(campo) ?? "")
      .trim()
      .slice(0, largo);

  const id = texto("id");
  const nombre = texto("nombre");
  if (!nombre) return error("Escribe el nombre.");
  const precio = aCentavos(texto("precio"));
  if (!precio) return error("Revisa el precio. Ejemplo: 855.00");
  const existencias = aExistencias(texto("existencias"));
  if (existencias === undefined) return error("La cantidad debe ser un número entero, o quedar vacía.");
  const coleccion: Coleccion = form.get("coleccion") === "ropa" ? "ropa" : "bolsas";
  const tipo = tipos[coleccion].some((t) => t.id === form.get("tipo")) ? texto("tipo") : null;
  const color = Object.hasOwn(colores, texto("color")) ? texto("color") : null;
  const tallas = [...new Set(texto("tallas").split(",").map((t) => t.trim()).filter(Boolean))];
  const datos = {
    nombre,
    precio,
    coleccion,
    tipo,
    color,
    descripcion: texto("descripcion", 3000),
    detalles: texto("detalles", 3000).split("\n").map((d) => d.trim()).filter(Boolean),
    tallas: tallas.length ? tallas : null,
    activo: form.get("activo") === "on",
  };

  let productoId = id;
  let disponible = false;
  try {
    if (id) {
      const [p] = await db()<{ existencias: number | null; activo: boolean }[]>`
        update productos set ${db()(datos)} where id = ${id} returning existencias, activo`;
      if (!p) return error("Este producto ya no existe.");
      disponible = p.activo && p.existencias !== 0;
    } else {
      const modelo = aSlug(nombre);
      if (!modelo) return error("El nombre necesita al menos una letra o un número.");
      const slug = [modelo, color].filter(Boolean).join("-");
      const [p] = await db()<{ id: string }[]>`
        insert into productos ${db()({ ...datos, existencias, slug, modelo })}
        on conflict (slug) do nothing returning id`;
      if (!p) return error("Ya existe un producto con ese nombre y color.");
      productoId = p.id;
      await db()`update productos set orden = (select max(orden) + 1 from productos) where id = ${p.id}`;
    }
  } catch (e) {
    console.error("No se pudo guardar el producto", e);
    return error("No se pudo guardar. Inténtalo de nuevo.");
  }

  refresh();
  if (!id) return { ok: true, mensaje: "Producto agregado." };
  return disponible ? avisarExistencia(productoId, "Guardado.") : { ok: true, mensaje: "Guardado." };
}

/** Manda los correos pendientes de un producto que ya tiene piezas y completa el mensaje de guardado. */
async function avisarExistencia(productoId: string, mensaje: string): Promise<Resultado> {
  try {
    const n = await enviarCorreosPendientes(productoId);
    const [{ porWhatsapp }] = await db()<{ porWhatsapp: number }[]>`
      select count(*)::int as "porWhatsapp" from avisos_existencia
      where producto_id = ${productoId} and medio = 'whatsapp' and avisado is null`;
    return {
      ok: true,
      mensaje: [
        mensaje,
        n > 0 && `Correos de aviso enviados: ${n}.`,
        porWhatsapp > 0 && `Falta escribir por WhatsApp a ${porWhatsapp === 1 ? "1 persona" : `${porWhatsapp} personas`}. Abre este producto en Inventario.`,
      ]
        .filter(Boolean)
        .join(" "),
    };
  } catch (e) {
    console.error("No se pudieron enviar los avisos", e);
    return error(`${mensaje} Los correos de aviso no salieron y siguen pendientes en Inventario.`);
  }
}

/** Suma, resta o corrige la cantidad sin borrar una venta que entre al mismo tiempo. */
export async function ajustarExistencias(_previo: Resultado, form: FormData): Promise<Resultado> {
  if (!(await esAdmin())) return error(SESION_VENCIDA);
  const id = String(form.get("id") ?? "");
  const modo = form.get("modo");
  const n = aExistencias(String(form.get("piezas") ?? "").trim());
  if (n === undefined || (modo !== "corregir" && !n)) return error("Escribe cuántas piezas.");

  let p: { existencias: number | null; activo: boolean } | undefined;
  try {
    if (modo === "corregir") {
      const previas = aExistencias(String(form.get("previas") ?? "")) ?? null;
      [p] = await db()<{ existencias: number | null; activo: boolean }[]>`
        update productos set existencias = ${n}
        where id = ${id} and existencias is not distinct from ${previas}::int returning existencias, activo`;
    } else {
      const cambio = modo === "restar" ? -Number(n) : Number(n);
      [p] = await db()<{ existencias: number; activo: boolean }[]>`
        update productos set existencias = existencias + ${cambio}
        where id = ${id} and existencias + ${cambio} between 0 and 999999 returning existencias, activo`;
    }
  } catch (e) {
    console.error("No se pudo ajustar la cantidad", e);
    return error("No se pudo guardar. Inténtalo de nuevo.");
  }
  refresh();
  if (!p) return error(modo === "restar" ? "No hay tantas piezas disponibles." : "La cantidad cambió. Revísala e inténtalo de nuevo.");
  const quedan = p.existencias === null ? "Sin límite" : p.existencias === 1 ? "Queda 1" : `Quedan ${p.existencias}`;
  const mensaje = `Guardado. ${quedan}.`;
  return modo !== "restar" && p.activo && p.existencias !== 0 ? avisarExistencia(id, mensaje) : { ok: true, mensaje };
}

/**
 * Registra piezas vendidas en persona y las descuenta. Las apartadas también se pueden vender: la pieza ya salió.
 * Si esa compra en línea se paga después, el pedido queda marcado como "Faltan piezas".
 */
export async function registrarVentaEnPersona(form: FormData): Promise<Resultado> {
  if (!(await esAdmin())) return error(SESION_VENCIDA);
  const id = String(form.get("id") ?? "");
  const cantidad = aExistencias(String(form.get("piezas") ?? "").trim());
  if (!cantidad) return error("Escribe cuántas piezas vendiste.");
  const precio = aCentavos(String(form.get("precio") ?? ""));
  if (!precio) return error("Revisa el precio. Ejemplo: 855.00");

  let resultado: Resultado;
  try {
    resultado = await db().begin(async (tx) => {
      const [p] = await tx<{ nombre: string; color: string | null; existencias: number | null }[]>`
        select nombre, color, existencias from productos where id = ${id} for update`;
      if (!p) return error("Este producto ya no existe.");
      if (p.existencias !== null && p.existencias < cantidad)
        return error(`Solo hay ${p.existencias} en el inventario. Si vendiste más, corrige primero la cantidad.`);
      const [{ apartadas: enPago }] = await tx<{ apartadas: number }[]>`
        select ${apartadas()} as apartadas from productos p where id = ${id}`;
      await tx`update productos set existencias = existencias - ${cantidad} where id = ${id}`;
      await tx`
        insert into ventas_en_persona (producto_id, nombre, color, precio, cantidad, descontada)
        values (${id}, ${p.nombre}, ${p.color}, ${precio}, ${cantidad}, ${p.existencias !== null})`;
      if (p.existencias === null) return { ok: true, mensaje: "Venta registrada. Sigue sin límite." };
      const quedan = p.existencias - cantidad;
      const mensaje = `Venta registrada. ${quedan === 1 ? "Queda 1" : `Quedan ${quedan}`}.`;
      return {
        ok: true,
        mensaje: quedan < enPago ? `${mensaje} Alguien está pagando en línea una pieza que ya no alcanza. Si paga, su pedido dirá "Faltan piezas".` : mensaje,
      };
    });
  } catch (e) {
    console.error("No se pudo registrar la venta en persona", e);
    return error("No se pudo guardar. Inténtalo de nuevo.");
  }
  refresh();
  return resultado;
}

/** Quita una venta en persona de las cifras y devuelve sus piezas al inventario, si se habían descontado. */
export async function anularVentaEnPersona(id: string): Promise<Resultado> {
  if (!(await esAdmin())) return error(SESION_VENCIDA);
  let p: { id: string; existencias: number | null; activo: boolean } | undefined;
  try {
    p = await db().begin(async (tx) => {
      const [v] = await tx<{ producto_id: string | null; cantidad: number; descontada: boolean }[]>`
        update ventas_en_persona set anulada = now()
        where id = ${String(id)} and anulada is null returning producto_id, cantidad, descontada`;
      if (!v?.producto_id || !v.descontada) return undefined;
      const [producto] = await tx<{ id: string; existencias: number | null; activo: boolean }[]>`
        update productos set existencias = existencias + ${v.cantidad} where id = ${v.producto_id}
        returning id, existencias, activo`;
      return producto;
    });
  } catch (e) {
    console.error("No se pudo anular la venta en persona", e);
    return error("No se pudo anular. Inténtalo de nuevo.");
  }
  refresh();
  return p?.activo && p.existencias ? avisarExistencia(p.id, "Venta anulada.") : { ok: true, mensaje: "Venta anulada." };
}

/** Cambia el paso del envío de un pedido pagado. No le avisa al cliente. */
export async function cambiarEntrega(id: string, entrega: string): Promise<Resultado> {
  if (!(await esAdmin())) return error(SESION_VENCIDA);
  if (!esEntrega(entrega)) return error("Elige un estatus de la lista.");
  try {
    const [p] = await db()<{ id: string }[]>`
      update pedidos set entrega = ${entrega} where id = ${String(id)} and estado = 'pagado' returning id`;
    refresh();
    return p ? { ok: true, mensaje: "Guardado." } : error("Este pedido ya no está pagado. Revísalo antes de enviarlo.");
  } catch (e) {
    console.error("No se pudo cambiar el estatus del envío", e);
    return error("No se pudo guardar. Inténtalo de nuevo.");
  }
}

export async function marcarAvisado(form: FormData) {
  if (!(await esAdmin())) return;
  await db()`update avisos_existencia set avisado = now() where id = ${String(form.get("id"))} and avisado is null`;
  refresh();
}
