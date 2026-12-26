import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { esAdmin, hayPanel } from "@/lib/admin";
import { textoAviso, type Aviso } from "@/lib/avisos";
import { hayCorreo } from "@/lib/correo";
import { db, hayBaseDeDatos } from "@/lib/db";
import { marcarAvisado, salir } from "./acciones";
import { EditorProducto, Entrada, type ProductoEditable } from "./Formularios";

export const metadata: Metadata = { title: "Panel", robots: { index: false, follow: false } };

const Nota = ({ children }: { children: React.ReactNode }) => <p className="max-w-2xl text-xl">{children}</p>;

function Avisos({ avisos, producto: p }: { avisos: Aviso[]; producto: ProductoEditable }) {
  const disponible = p.activo && p.existencias !== 0;
  return (
    <div className="mt-6 border-t border-linea pt-4">
      <h3 className="text-xl">
        {avisos.length === 1 ? "1 persona espera" : `${avisos.length} personas esperan`} esta pieza
      </h3>
      <ul className="mt-2">
        {avisos.map((a) => {
          const texto = encodeURIComponent(textoAviso(p));
          const enlace =
            a.medio === "whatsapp"
              ? `https://wa.me/${a.contacto}?text=${texto}`
              : `mailto:${encodeURIComponent(a.contacto)}?subject=${encodeURIComponent(`${p.nombre} ya está disponible`)}&body=${texto}`;
          return (
            <li key={a.id} className="flex flex-wrap items-center gap-x-5 border-b border-linea py-1">
              <span className="min-w-0 flex-1 break-all">{a.medio === "whatsapp" ? `+${a.contacto}` : a.contacto}</span>
              {disponible && (
                <a href={enlace} target="_blank" rel="noreferrer" className="etiqueta enlace py-3">
                  {a.medio === "whatsapp" ? "Escribir por WhatsApp" : "Escribir correo"}
                </a>
              )}
              <form action={marcarAvisado}>
                <input type="hidden" name="id" value={a.id} />
                <button type="submit" className="etiqueta enlace py-3">
                  Quitar de la lista
                </button>
              </form>
            </li>
          );
        })}
      </ul>
      {!disponible && <p className="mt-2 text-base text-gris">Podrás escribirles cuando pongas piezas disponibles.</p>}
    </div>
  );
}

async function Contenido() {
  await connection();
  if (!hayPanel())
    return (
      <Nota>
        El panel está cerrado. Para abrirlo, define la variable ADMIN_CLAVE en Railway con una clave de al menos 12
        caracteres.
      </Nota>
    );
  if (!hayBaseDeDatos()) return <Nota>El panel necesita una base de datos. Define DATABASE_URL.</Nota>;
  if (!(await esAdmin())) return <Entrada />;

  const [productos, avisos] = await Promise.all([
    db()<ProductoEditable[]>`
      select id, slug, nombre, precio, coleccion, tipo, color, descripcion, detalles, tallas, existencias, activo
      from productos order by orden, id`,
    db()<Aviso[]>`
      select id, producto_id, medio, contacto, creado from avisos_existencia where avisado is null order by creado`,
  ]);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6">
        <Nota>
          Lo que guardes aquí se ve en la tienda en menos de un minuto, sin recargar. Cada venta pagada descuenta la
          cantidad sola.
          {!hayCorreo() && " Los avisos por correo se mandan a mano hasta que conectes el envío automático."}
        </Nota>
        <form action={salir}>
          <button type="submit" className="etiqueta enlace py-3">
            Cerrar sesión
          </button>
        </form>
      </div>
      <ul>
        {productos.map((p) => {
          const suyos = avisos.filter((a) => a.producto_id === p.id);
          return (
            <li key={p.id} className="border-t border-linea py-8">
              <EditorProducto producto={p} />
              {suyos.length > 0 && <Avisos avisos={suyos} producto={p} />}
            </li>
          );
        })}
      </ul>
      <details className="border-y border-linea py-6">
        <summary className="text-2xl">Agregar un producto</summary>
        <div className="pt-6">
          <EditorProducto />
        </div>
      </details>
    </>
  );
}

export default function Panel() {
  return (
    <div className="mx-auto min-h-[60vh] max-w-5xl px-5">
      <h1 className="titular pb-8 pt-12 text-5xl">Productos y existencias</h1>
      <Suspense>
        <Contenido />
      </Suspense>
    </div>
  );
}
