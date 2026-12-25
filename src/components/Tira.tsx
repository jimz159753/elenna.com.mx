"use client";

import { useRef } from "react";
import { Flecha } from "./Iconos";

/** Fila con desplazamiento horizontal y flechas en escritorio. */
export function Tira({ children, etiqueta }: { children: React.ReactNode; etiqueta: string }) {
  const ref = useRef<HTMLUListElement>(null);
  const mover = (d: number) =>
    ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.7, behavior: "smooth" });
  return (
    <div className="flex items-center gap-1" role="group" aria-label={etiqueta}>
      <button type="button" aria-label="Anterior" onClick={() => mover(-1)} className="hidden shrink-0 p-2 lg:block">
        <Flecha className="size-6 rotate-180" />
      </button>
      <ul ref={ref} className="sin-barra flex min-w-0 flex-1 snap-x overflow-x-auto">
        {children}
      </ul>
      <button type="button" aria-label="Siguiente" onClick={() => mover(1)} className="hidden shrink-0 p-2 lg:block">
        <Flecha className="size-6" />
      </button>
    </div>
  );
}
