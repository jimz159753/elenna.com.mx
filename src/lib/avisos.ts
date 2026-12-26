import "server-only";
import { db } from "./db";
import { urlTienda } from "./mercadopago";
import { sitio } from "./sitio";

export type Medio = "correo" | "whatsapp";
export type Aviso = { id: string; producto_id: string; medio: Medio; contacto: string; creado: Date };

/** Resend envía los correos; sin sus dos variables, los avisos se mandan a mano desde el panel. */
export const hayCorreo = () => Boolean(process.env.RESEND_API_KEY && process.env.CORREO_REMITENTE);

export const textoAviso = (p: { nombre: string; slug: string }) =>
  `¡Hola! ${p.nombre}, de ${sitio.nombre}, ya está disponible otra vez: ${urlTienda()}/producto/${p.slug}`;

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

/** Manda los correos pendientes de una pieza disponible. Devuelve cuántos salieron. */
export async function enviarCorreosPendientes(productoId: string) {
  if (!hayCorreo()) return 0;
  let enviados = 0;
  for (;;) {
    // Se marcan antes de enviar para que dos envíos simultáneos no repitan correos.
    const lote = await db()<{ id: string; contacto: string; nombre: string; slug: string }[]>`
      update avisos_existencia a set avisado = now()
      from productos p
      where p.id = a.producto_id and p.activo and p.existencias is distinct from 0
        and a.id in (select id from avisos_existencia
                     where producto_id = ${productoId} and medio = 'correo' and avisado is null
                     order by id limit 100 for update skip locked)
      returning a.id, a.contacto, p.nombre, p.slug`;
    if (!lote.length) return enviados;
    try {
      const respuesta = await fetch("https://api.resend.com/emails/batch", {
        method: "POST",
        headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
        body: JSON.stringify(
          lote.map((a) => ({
            from: process.env.CORREO_REMITENTE,
            to: [a.contacto],
            subject: `${a.nombre} ya está disponible`,
            text: `${textoAviso(a)}\n\nRecibes este correo porque pediste que te avisáramos. No te enviaremos más mensajes por esta solicitud.`,
          })),
        ),
        signal: AbortSignal.timeout(15_000),
      });
      if (!respuesta.ok) throw new Error(`Resend respondió ${respuesta.status}: ${await respuesta.text()}`);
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
