"use server";

import { refresh } from "next/cache";
import { abrirSesion, cerrarSesion, claveCorrecta, esAdmin } from "@/lib/admin";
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

/** Crea o actualiza un producto. Si vuelve a haber piezas, manda los correos pendientes. */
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
  let volvio = false;
  try {
    if (id) {
      const previas = aExistencias(texto("previas")) ?? null;
      const fallo = await db().begin(async (tx) => {
        const [p] = await tx<{ existencias: number | null; activo: boolean }[]>`
          select existencias, activo from productos where id = ${id} for update`;
        if (!p) return "Este producto ya no existe.";
        const cambiaCantidad = existencias !== previas;
        // Una venta pudo descontar piezas mientras se editaba: no la borres con un número viejo.
        if (cambiaCantidad && p.existencias !== previas)
          return `La cantidad cambió a ${p.existencias ?? "sin límite"} mientras editabas. Recarga la página y corrígela.`;
        const finales = cambiaCantidad ? existencias : p.existencias;
        await tx`update productos set ${tx({ ...datos, existencias: finales })} where id = ${id}`;
        volvio = datos.activo && finales !== 0;
        return null;
      });
      if (fallo) return error(fallo);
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
  return volvio ? avisarExistencia(productoId, "Guardado.") : { ok: true, mensaje: "Guardado." };
}

/** Manda los correos pendientes de un producto que ya tiene piezas y completa el mensaje de guardado. */
async function avisarExistencia(productoId: string, mensaje: string): Promise<Resultado> {
  try {
    const n = await enviarCorreosPendientes(productoId);
    return { ok: true, mensaje: n ? `${mensaje} Correos de aviso enviados: ${n}.` : mensaje };
  } catch (e) {
    console.error("No se pudieron enviar los avisos", e);
    return error(`${mensaje} Los correos de aviso no salieron y siguen pendientes en Productos.`);
  }
}

/** Suma o resta piezas sobre la cantidad actual, para no borrar una venta que entre al mismo tiempo. */
export async function ajustarExistencias(_previo: Resultado, form: FormData): Promise<Resultado> {
  if (!(await esAdmin())) return error(SESION_VENCIDA);
  const id = String(form.get("id") ?? "");
  const modo = form.get("modo");
  const n = aExistencias(String(form.get("piezas") ?? "").trim());
  if (n === null || n === undefined || (modo !== "fijar" && n === 0)) return error("Escribe cuántas piezas.");

  let p: { existencias: number; activo: boolean } | undefined;
  try {
    if (modo === "fijar") {
      [p] = await db()<{ existencias: number; activo: boolean }[]>`
        update productos set existencias = ${n} where id = ${id} and existencias is null returning existencias, activo`;
    } else {
      const cambio = modo === "restar" ? -n : n;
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
  const mensaje = `Guardado. ${p.existencias === 1 ? "Queda 1" : `Quedan ${p.existencias}`}.`;
  return modo !== "restar" && p.activo && p.existencias > 0 ? avisarExistencia(id, mensaje) : { ok: true, mensaje };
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
