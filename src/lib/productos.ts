import "server-only";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";
import { COOKIE_PEDIDO, disponibles, esIdPedido } from "./apartados";
import { colores, type Coleccion, type Producto } from "./catalogo";
import { db, hayBaseDeDatos } from "./db";
import { productosDemo } from "./productos-demo";

type Fila = Omit<Producto, "edicion" | "agotado">;

/**
 * Productos activos, una sola consulta por petición. `existencias` ya descuenta lo que otros clientes están pagando.
 * Sin DATABASE_URL en desarrollo, usa los de ejemplo.
 */
export const obtenerProductos = cache(async (): Promise<Producto[]> => {
  await connection();
  if (!hayBaseDeDatos() && process.env.NODE_ENV === "development") return productosDemo;
  const ultimo = (await cookies()).get(COOKIE_PEDIDO)?.value;
  const filas = await db()<Fila[]>`
    select slug, modelo, nombre, coleccion, tipo, color, precio, descripcion, detalles, tallas,
           imagen, escena, textura, fotos,
           ${disponibles(esIdPedido(ultimo) ? ultimo : null)} as existencias
    from productos p where activo order by orden, id`;
  return filas.map((p) => ({ ...p, edicion: edicion(p.coleccion, p.color), agotado: p.existencias === 0 }));
});

/** Cambia cuando cambia cualquier dato visible de un producto. */
export const versionCatalogo = (productos: Producto[]) =>
  createHash("sha256").update(JSON.stringify(productos)).digest("hex").slice(0, 16);

function edicion(coleccion: Coleccion, color: string | null) {
  const material = coleccion === "bolsas" ? "Piel" : "Lino";
  if (!color || !colores[color]) return material;
  const nombre = colores[color].nombre;
  // Una bolsa color piel no debe decir "Edición piel piel".
  return `Edición ${(nombre === material ? "color" : material).toLowerCase()} ${nombre.toLowerCase()}`;
}
