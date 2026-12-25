import type { MetadataRoute } from "next";
import { colecciones } from "@/lib/catalogo";
import { obtenerProductos } from "@/lib/productos";
import { sitio } from "@/lib/sitio";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const productos = await obtenerProductos();
  return [
    "",
    ...Object.keys(colecciones).map((c) => `/coleccion/${c}`),
    ...productos.map((p) => `/producto/${p.slug}`),
    "/nuestra-historia",
    "/ayuda",
  ].map((ruta) => ({ url: sitio.url + ruta }));
}
