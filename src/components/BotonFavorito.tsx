"use client";

import { alternarFavorito, useFavoritos } from "@/lib/tienda";
import { Corazon } from "./Iconos";

export function BotonFavorito({ slug, nombre, className = "" }: { slug: string; nombre: string; className?: string }) {
  const activo = useFavoritos().includes(slug);
  return (
    <button
      type="button"
      aria-pressed={activo}
      aria-label={`Guardar ${nombre} en favoritos`}
      onClick={() => alternarFavorito(slug)}
      className={`flex items-center justify-center ${className}`}
    >
      <Corazon className="size-5" lleno={activo} />
    </button>
  );
}
