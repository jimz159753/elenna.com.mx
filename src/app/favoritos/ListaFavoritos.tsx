"use client";

import Link from "next/link";
import { useCatalogo } from "@/components/CatalogoProvider";
import { Tarjeta } from "@/components/Tarjeta";
import { useFavoritos } from "@/lib/tienda";

export function ListaFavoritos() {
  const productos = useCatalogo();
  const guardados = useFavoritos().flatMap((slug) => productos.find((p) => p.slug === slug) ?? []);
  if (!guardados.length)
    return (
      <div className="flex flex-col items-center gap-6 py-24 text-center">
        <p className="max-w-md text-2xl">Todavía no guardas ninguna pieza. Toca el corazón de las que quieras recordar.</p>
        <Link href="/coleccion/todo" className="etiqueta boton">
          Descubrir la colección
        </Link>
      </div>
    );
  return (
    <ul className="grid grid-cols-2 gap-x-2.5 gap-y-10 lg:grid-cols-4">
      {guardados.map((p) => (
        <li key={p.slug}>
          <Tarjeta producto={p} compraRapida />
        </li>
      ))}
    </ul>
  );
}
