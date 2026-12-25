"use client";

import { createContext, use } from "react";
import type { Producto } from "@/lib/catalogo";

const Contexto = createContext<Promise<Producto[]> | null>(null);

/** Comparte los productos con la bolsa, los favoritos, el menú y el buscador. */
export function CatalogoProvider({ productos, children }: { productos: Promise<Producto[]>; children: React.ReactNode }) {
  return <Contexto value={productos}>{children}</Contexto>;
}

/** Suspende hasta tener los productos: úsalo dentro de un <Suspense>. */
export function useCatalogo() {
  const promesa = use(Contexto);
  if (!promesa) throw new Error("Falta <CatalogoProvider>");
  return use(promesa);
}
