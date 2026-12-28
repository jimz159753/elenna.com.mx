"use server";

import { disponibles } from "@/lib/apartados";
import { hayBaseDeDatos, db } from "@/lib/db";
import { normalizarContacto, type Medio } from "@/lib/avisos";
import { dentroDelLimite } from "@/lib/limite";

export type EstadoAviso = { tipo: "inicial" | "listo" | "prueba" | "disponible" } | { tipo: "error"; mensaje: string };

export async function pedirAviso(_previo: EstadoAviso, form: FormData): Promise<EstadoAviso> {
  const medio: Medio = form.get("medio") === "whatsapp" ? "whatsapp" : "correo";
  const contacto = normalizarContacto(medio, String(form.get("contacto") ?? ""));
  if (!contacto)
    return { tipo: "error", mensaje: medio === "correo" ? "Revisa el correo." : "Escribe tu número a 10 dígitos." };
  if (!(await dentroDelLimite("aviso", 20, 60)))
    return { tipo: "error", mensaje: "Recibimos demasiadas solicitudes. Inténtalo más tarde." };
  if (!hayBaseDeDatos()) return { tipo: "prueba" };

  try {
    const [p] = await db()<{ id: string; existencias: number | null }[]>`
      select id, ${disponibles()} as existencias from productos p where slug = ${String(form.get("slug"))} and activo`;
    if (!p) return { tipo: "error", mensaje: "Esta pieza ya no está en la tienda." };
    if (p.existencias !== 0) return { tipo: "disponible" };
    await db()`
      insert into avisos_existencia (producto_id, medio, contacto) values (${p.id}, ${medio}, ${contacto})
      on conflict do nothing`;
    return { tipo: "listo" };
  } catch (e) {
    console.error("No se pudo guardar el aviso", e);
    return { tipo: "error", mensaje: "No pudimos guardar tu solicitud. Inténtalo de nuevo en unos minutos." };
  }
}
