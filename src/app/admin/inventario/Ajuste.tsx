"use client";

import { startTransition, useActionState } from "react";
import { corregirExistencias } from "../acciones";

/** Reemplaza la cantidad disponible; vacía es sin límite. */
export function Ajuste({ id, nombre, existencias }: { id: string; nombre: string; existencias: number | null }) {
  const [resultado, corregir, guardando] = useActionState(corregirExistencias, null);
  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const datos = new FormData(e.currentTarget);
          startTransition(() => corregir(datos));
        }}
      >
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="previas" value={existencias ?? ""} />
        <label htmlFor={`cantidad-${id}`} className="etiqueta block pb-1 text-gris">
          {existencias === null ? "Poner una cantidad" : "Corregir la cantidad"}
        </label>
        <div className="flex items-center gap-2">
          <input
            key={existencias}
            id={`cantidad-${id}`}
            name="piezas"
            type="number"
            inputMode="numeric"
            min={0}
            max={999999}
            step={1}
            defaultValue={existencias ?? ""}
            placeholder="Sin límite"
            aria-label={`Cantidad exacta de ${nombre}; vacía es sin límite`}
            className="campo w-28 shrink-0 placeholder:text-gris"
          />
          <button
            type="submit"
            disabled={guardando}
            className="etiqueta min-h-11 flex-1 border border-olivo bg-olivo px-4 text-white transition-colors hover:bg-tinta disabled:opacity-50"
          >
            Guardar
          </button>
        </div>
      </form>
      <p role="status" className={resultado?.ok ? "font-medium text-[#375518]" : "text-[#9b2c1f]"}>
        {!guardando && resultado?.mensaje}
      </p>
    </div>
  );
}
