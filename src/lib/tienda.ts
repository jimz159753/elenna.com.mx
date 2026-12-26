"use client";

import { useMemo, useSyncExternalStore } from "react";
import { useCatalogo } from "@/components/CatalogoProvider";
import type { Producto } from "./catalogo";

/** Pequeño almacén reactivo; con `clave` se guarda en este navegador. */
function crearAlmacen<T>(inicial: T, clave?: string, valido?: (v: unknown) => v is T) {
  let valor = inicial;
  let cargado = !clave;
  const oyentes = new Set<() => void>();
  const avisar = () => oyentes.forEach((f) => f());

  const leer = () => {
    cargado = true;
    try {
      const v: unknown = JSON.parse(localStorage.getItem(clave!) ?? "null");
      valor = valido?.(v) ? v : inicial;
    } catch {
      valor = inicial;
    }
  };
  const obtener = () => {
    if (!cargado) leer();
    return valor;
  };
  const alCambiarPestana = (e: StorageEvent) => {
    if (e.key !== clave) return;
    leer();
    avisar();
  };

  return {
    obtener,
    fijar(cambio: (v: T) => T) {
      valor = cambio(obtener());
      if (clave) {
        try {
          localStorage.setItem(clave, JSON.stringify(valor));
        } catch {
          // Almacenamiento lleno o bloqueado: el valor sigue vivo en memoria.
        }
      }
      avisar();
    },
    useValor() {
      return useSyncExternalStore(
        (f) => {
          oyentes.add(f);
          if (clave && oyentes.size === 1) window.addEventListener("storage", alCambiarPestana);
          return () => {
            oyentes.delete(f);
            if (oyentes.size === 0) window.removeEventListener("storage", alCambiarPestana);
          };
        },
        obtener,
        () => inicial,
      );
    },
  };
}

export type Linea = { slug: string; talla: string | null; cantidad: number };
export type LineaConProducto = Linea & { producto: Producto };
export const MAX_POR_LINEA = 10;

/** Piezas de un producto que ya están en la bolsa, sumando tallas. */
const enBolsa = (ls: Linea[], slug: string) => ls.reduce((n, l) => (l.slug === slug ? n + l.cantidad : n), 0);

const esLinea = (l: unknown): l is Linea => {
  if (typeof l !== "object" || l === null) return false;
  const { slug, talla, cantidad } = l as Record<string, unknown>;
  return (
    typeof slug === "string" &&
    (talla === null || typeof talla === "string") &&
    Number.isInteger(cantidad) &&
    (cantidad as number) > 0
  );
};

const bolsa = crearAlmacen<Linea[]>([], "elenna-bolsa", (v): v is Linea[] => Array.isArray(v) && v.every(esLinea));
const favoritos = crearAlmacen<string[]>(
  [],
  "elenna-favoritos",
  (v): v is string[] => Array.isArray(v) && v.every((s) => typeof s === "string"),
);
const bolsaAbierta = crearAlmacen(false);

const misma = (a: Linea, slug: string, talla: string | null) => a.slug === slug && a.talla === talla;

export const abrirBolsa = () => bolsaAbierta.fijar(() => true);
export const cerrarBolsa = () => bolsaAbierta.fijar(() => false);
export const useBolsaAbierta = () => bolsaAbierta.useValor();

export function agregar({ slug, existencias }: Producto, talla: string | null) {
  bolsa.fijar((ls) =>
    existencias !== null && enBolsa(ls, slug) >= existencias
      ? ls
      : ls.some((l) => misma(l, slug, talla))
      ? ls.map((l) => (misma(l, slug, talla) ? { ...l, cantidad: Math.min(l.cantidad + 1, MAX_POR_LINEA) } : l))
      : [...ls, { slug, talla, cantidad: 1 }],
  );
  abrirBolsa();
}

export const cambiarCantidad = (slug: string, talla: string | null, cantidad: number) =>
  bolsa.fijar((ls) =>
    cantidad < 1
      ? ls.filter((l) => !misma(l, slug, talla))
      : ls.map((l) => (misma(l, slug, talla) ? { ...l, cantidad: Math.min(cantidad, MAX_POR_LINEA) } : l)),
  );

export const vaciarBolsa = () => bolsa.fijar(() => []);

/** Piezas guardadas, sin esperar al catálogo. */
export const usePiezas = () => bolsa.useValor().reduce((n, l) => n + l.cantidad, 0);

/** Suspende hasta tener el catálogo. */
export function useBolsa() {
  const catalogo = useCatalogo();
  const guardadas = bolsa.useValor();
  return useMemo(() => {
    const lineas: LineaConProducto[] = guardadas.flatMap((l) => {
      const producto = catalogo.find((p) => p.slug === l.slug);
      return producto ? [{ ...l, producto }] : [];
    });
    return {
      lineas,
      piezas: lineas.reduce((n, l) => n + l.cantidad, 0),
      /** Hay algo agotado o más piezas de las que quedan. */
      faltan: lineas.some((l) => l.producto.existencias !== null && enBolsa(lineas, l.slug) > l.producto.existencias),
      subtotal: lineas.reduce((n, l) => n + l.cantidad * l.producto.precio, 0),
    };
  }, [catalogo, guardadas]);
}

export const useFavoritos = () => favoritos.useValor();
export const alternarFavorito = (slug: string) =>
  favoritos.fijar((fs) => (fs.includes(slug) ? fs.filter((s) => s !== slug) : [...fs, slug]));
