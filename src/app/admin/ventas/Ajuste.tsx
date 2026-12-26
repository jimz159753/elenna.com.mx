"use client";

import { startTransition, useActionState } from "react";
import { ajustarExistencias } from "../acciones";

/** Suma piezas que llegaron o resta las vendidas fuera de la tienda. */
export function Ajuste({ id, nombre, sinLimite }: { id: string; nombre: string; sinLimite: boolean }) {
  const [resultado, ajustar, ajustando] = useActionState(ajustarExistencias, null);
  const boton = "etiqueta min-h-11 flex-1 border md:flex-none border-tinta px-3 transition-colors hover:bg-tinta hover:text-white disabled:opacity-50";
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const datos = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(() => ajustar(datos));
      }}
    >
      <input type="hidden" name="id" value={id} />
      <div className="flex items-center gap-2">
        <input
          name="piezas"
          type="number"
          inputMode="numeric"
          required
          min={sinLimite ? 0 : 1}
          max={999999}
          step={1}
          defaultValue={sinLimite ? "" : 1}
          aria-label={`Piezas de ${nombre}`}
          className="campo w-16 shrink-0"
        />
        {(sinLimite ? [["fijar", "Fijar cantidad"]] : [["sumar", "Sumar"], ["restar", "Restar"]]).map(([modo, texto]) => (
          <button key={modo} type="submit" name="modo" value={modo} disabled={ajustando} className={boton}>
            {texto}
          </button>
        ))}
      </div>
      <p role="status" className={`text-base ${resultado?.ok ? "text-olivo" : "text-[#9b2c1f]"}`}>
        {!ajustando && resultado?.mensaje}
      </p>
    </form>
  );
}
