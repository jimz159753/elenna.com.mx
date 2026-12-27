import type { Metadata } from "next";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { accesoCerrado, Navegacion, Nota } from "./Acceso";
import { EditorProducto, type ProductoEditable } from "./Formularios";

export const metadata: Metadata = { title: "Panel", robots: { index: false, follow: false } };

async function Contenido() {
  const cierre = await accesoCerrado();
  if (cierre) return cierre;

  const productos = await db()<ProductoEditable[]>`
    select id, slug, nombre, precio, coleccion, tipo, color, descripcion, detalles, tallas, existencias, activo
    from productos order by orden, id`;

  return (
    <>
      <Navegacion actual="/admin" />
      <div className="pb-6">
        <Nota>
          Cambia el nombre, el precio y la descripción de tus piezas. Se ve en la tienda en menos de un minuto, sin
          recargar. Las cantidades se llevan en Inventario.
        </Nota>
      </div>
      <ul className="space-y-4">
        {productos.map((p) => (
          <li key={p.id} className="border border-linea bg-white p-4 sm:p-6">
            <EditorProducto producto={p} />
          </li>
        ))}
      </ul>
      <details className="mt-4 border border-linea bg-white p-4 sm:p-6">
        <summary className="py-2 text-lg font-semibold">Agregar un producto</summary>
        <div className="pt-6">
          <EditorProducto />
        </div>
      </details>
    </>
  );
}

export default function Panel() {
  return (
    <>
      <h1 className="titular pb-6 pt-10 text-5xl">Productos</h1>
      <Suspense>
        <Contenido />
      </Suspense>
    </>
  );
}
