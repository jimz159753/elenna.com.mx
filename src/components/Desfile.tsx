"use client";

import Link from "next/link";
import { useState } from "react";
import { nombreCompleto, type Producto } from "@/lib/catalogo";
import { Foto } from "./Foto";
import { Pausa, Reproducir } from "./Iconos";

/** Fila de productos que avanza sola, con botón de pausa. */
export function Desfile({ productos, repeticiones }: { productos: Producto[]; repeticiones: number }) {
  const [pausa, setPausa] = useState(false);
  return (
    <div className="sin-barra relative overflow-hidden pb-12 motion-reduce:overflow-x-auto">
      <div className="desfile flex w-max" data-pausa={pausa}>
        {Array.from({ length: repeticiones * 2 }, (_, copia) => (
          <ul key={copia} aria-hidden={copia > 0} className="flex shrink-0">
            {productos.map((p) => (
              <li key={p.slug}>
                <Link
                  href={`/producto/${p.slug}`}
                  tabIndex={copia ? -1 : undefined}
                  className="relative mx-2 block aspect-[4/5] w-36 lg:mx-5 lg:w-48"
                >
                  <Foto src={p.imagen} alt={nombreCompleto(p)} sizes="12rem" className="object-contain" />
                </Link>
              </li>
            ))}
          </ul>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setPausa(!pausa)}
        aria-label={pausa ? "Reanudar el movimiento" : "Pausar el movimiento"}
        className="absolute bottom-1 right-1 p-3 motion-reduce:hidden"
      >
        {pausa ? <Reproducir /> : <Pausa />}
      </button>
    </div>
  );
}
