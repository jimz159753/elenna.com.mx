import "server-only";
import { disponibles } from "./apartados";
import { conColor } from "./catalogo";
import { enviarCorreos, hayCorreo } from "./correo";
import { db } from "./db";
import { urlTienda } from "./mercadopago";
import { sitio } from "./sitio";

export type Medio = "correo" | "whatsapp";
export type Aviso = { id: string; producto_id: string; medio: Medio; contacto: string; creado: Date };

export const textoAviso = (p: { nombre: string; color: string | null; slug: string }) =>
  `¡Hola! ${conColor(p)}, de ${sitio.nombre}, ya está disponible otra vez: ${urlTienda()}/producto/${p.slug}`;

/** Deja el contacto en un formato único, o null si no es válido. */
export function normalizarContacto(medio: Medio, valor: string) {
  if (medio === "correo") {
    const correo = valor.trim().toLowerCase();
    return correo.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) ? correo : null;
  }
  const digitos = valor.replace(/\D/g, "");
  if (digitos.length === 10) return `52${digitos}`;
  if (/^521\d{10}$/.test(digitos)) return `52${digitos.slice(3)}`;
  if (/^52\d{10}$/.test(digitos)) return digitos;
  return valor.trim().startsWith("+") && digitos.length >= 10 && digitos.length <= 15 ? digitos : null;
}

/** Confirma por correo que la persona quedó anotada; el aviso de que la pieza volvió se manda después. */
export async function confirmarAviso(p: { nombre: string; color: string | null; slug: string }, correo: string) {
  if (!hayCorreo()) return;
  const pieza = conColor(p);
  await enviarCorreos([
    {
      to: correo,
      subject: `Te avisaremos cuando vuelva ${pieza}`,
      text: `¡Hola! Quedaste en la lista de espera de ${pieza}, de ${sitio.nombre}. Por ahora está agotada; te escribiremos a este correo en cuanto vuelva.\n\nPuedes verla aquí: ${urlTienda()}/producto/${p.slug}\n\nSi no pediste este aviso, ignora este mensaje.`,
    },
  ]);
}

/** Manda los correos pendientes de una pieza disponible. Devuelve cuántos salieron. */
export async function enviarCorreosPendientes(productoId: string) {
  if (!hayCorreo()) return 0;
  let enviados = 0;
  for (;;) {
    // Se marcan antes de enviar para que dos envíos simultáneos no repitan correos.
    const lote = await db()<{ id: string; contacto: string; nombre: string; color: string | null; slug: string }[]>`
      update avisos_existencia a set avisado = now()
      from productos p
      where p.id = a.producto_id and p.activo and ${disponibles()} is distinct from 0
        and a.id in (select id from avisos_existencia
                     where producto_id = ${productoId} and medio = 'correo' and avisado is null
                     order by id limit 100 for update skip locked)
      returning a.id, a.contacto, p.nombre, p.color, p.slug`;
    if (!lote.length) return enviados;
    try {
      await enviarCorreos(
        lote.map((a) => ({
          to: a.contacto,
          subject: `${conColor(a)} ya está disponible`,
          text: `${textoAviso(a)}\n\nRecibes este correo porque pediste que te avisáramos. No te enviaremos más mensajes por esta solicitud.`,
        })),
      );
    } catch (e) {
      // Si entre tanto la persona volvió a pedir el aviso, ya hay uno pendiente y este no hace falta.
      await db()`
        update avisos_existencia a set avisado = null
        where id = any(${lote.map((a) => a.id)}::bigint[])
          and not exists (select 1 from avisos_existencia b where b.producto_id = a.producto_id
                          and b.medio = a.medio and b.contacto = a.contacto and b.avisado is null)`;
      throw e;
    }
    enviados += lote.length;
  }
}

/** Al cancelarse un pedido, avisa a quienes esperaban las piezas que tenía apartadas. */
export async function avisarPiezasSueltas(pedidoId: string) {
  const productos = await db()<{ producto_id: string }[]>`
    select distinct producto_id from pedido_lineas where pedido_id = ${pedidoId} and producto_id is not null`;
  for (const p of productos) await enviarCorreosPendientes(p.producto_id);
}
