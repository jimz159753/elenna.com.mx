import { obtenerProductos, versionCatalogo } from "@/lib/productos";

/** Huella del catálogo: las pestañas abiertas la consultan para saber si algo cambió. */
export async function GET() {
  return Response.json(
    { version: versionCatalogo(await obtenerProductos()) },
    { headers: { "cache-control": "no-store" } },
  );
}
