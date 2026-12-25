import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import { colores, type Coleccion, type Producto } from "./catalogo";
import { db, hayBaseDeDatos } from "./db";
import { productosDemo } from "./productos-demo";

type Fila = Omit<Producto, "edicion" | "agotado"> & { existencias: number | null };

/** Productos activos, una sola consulta por petición. Sin DATABASE_URL en desarrollo, usa los de ejemplo. */
export const obtenerProductos = cache(async (): Promise<Producto[]> => {
  await connection();
  if (!hayBaseDeDatos() && process.env.NODE_ENV === "development") return productosDemo;
  const filas = await db()<Fila[]>`
    select slug, modelo, nombre, coleccion, tipo, color, precio, descripcion, detalles, tallas,
           imagen, escena, textura, existencias
    from productos where activo order by orden, id`;
  return filas.map(({ existencias, ...p }) => ({ ...p, edicion: edicion(p.coleccion, p.color), agotado: existencias === 0 }));
});

function edicion(coleccion: Coleccion, color: string | null) {
  const material = coleccion === "bolsas" ? "Piel" : "Lino";
  return color && colores[color] ? `Edición ${material.toLowerCase()} ${colores[color].nombre.toLowerCase()}` : material;
}
