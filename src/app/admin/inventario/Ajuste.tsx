"use client";

import { startTransition, useActionState } from "react";
import { ajustarExistencias } from "../acciones";

const boton =
  "etiqueta min-h-11 flex-1 border border-olivo px-4 transition-colors hover:bg-tinta hover:text-white disabled:opacity-50 md:flex-none";

/** Suma o resta piezas a lo que hay; "Corregir la cantidad" la reemplaza después de un conteo. */
export function Ajuste({ id, nombre, existencias }: { id: string; nombre: string; existencias: number | null }) {
  const [resultado, ajustar, ajustando] = useActionState(ajustarExistencias, null);
  const enviar = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const datos = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    startTransition(() => ajustar(datos));
  };
  return (
    <div>
      {existencias !== null && (
        <form onSubmit={enviar} className="flex items-center gap-2">
          <input type="hidden" name="id" value={id} />
          <input
            name="piezas"
            type="number"
            inputMode="numeric"
            required
            min={1}
            max={999999}
            step={1}
            defaultValue={1}
            aria-label={`Piezas de ${nombre} que sumas o restas`}
            className="campo w-16 shrink-0"
          />
          <button type="submit" name="modo" value="sumar" disabled={ajustando} className={`${boton} bg-olivo text-white`}>
            Sumar
          </button>
          <button type="submit" name="modo" value="restar" disabled={ajustando} className={boton}>
            Restar
          </button>
        </form>
      )}
      <details>
        <summary className="etiqueta enlace py-3.5">
          {existencias === null ? "Poner una cantidad" : "Corregir la cantidad"}
        </summary>
        <form onSubmit={enviar} className="flex items-center gap-2 pb-2">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="previas" value={existencias ?? ""} />
          <input
            key={existencias}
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
          <button type="submit" name="modo" value="corregir" disabled={ajustando} className={boton}>
            Guardar
          </button>
        </form>
      </details>
      <p role="status" className={`${resultado?.ok ? "font-medium text-[#375518]" : "text-[#9b2c1f]"}`}>
        {!ajustando && resultado?.mensaje}
      </p>
    </div>
  );
}
