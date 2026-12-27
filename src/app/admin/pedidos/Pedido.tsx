"use client";

import { startTransition, useOptimistic, useState } from "react";
import { entregas, type Entrega } from "@/lib/entregas";
import { cambiarEntrega, type Resultado } from "../acciones";
import { tonoEntrega, tonos } from "../Insignia";

/** Guarda el estatus en cuanto se elige. */
export function EstatusEntrega({ id, numero, entrega }: { id: string; numero: string; entrega: Entrega }) {
  const [valor, setValor] = useOptimistic(entrega);
  const [resultado, setResultado] = useState<Resultado>(null);
  const guardando = valor !== entrega;
  return (
    <div>
      <label className="block">
        <span className="etiqueta block pb-1 text-gris">Estatus del envío</span>
        <select
          aria-label={`Estatus del envío del pedido ${numero}`}
          value={valor}
          disabled={guardando}
          onChange={(e) => {
            const nuevo = e.target.value as Entrega;
            startTransition(async () => {
              setValor(nuevo);
              const r = await cambiarEntrega(id, nuevo).catch(() => ({
                ok: false,
                mensaje: "No se pudo guardar. Inténtalo de nuevo.",
              }));
              startTransition(() => setResultado(r));
            });
          }}
          className={`min-h-11 w-full border px-2.5 text-base font-semibold ${tonos[tonoEntrega[valor]]}`}
        >
          {Object.entries(entregas).map(([valorEntrega, e]) => (
            <option key={valorEntrega} value={valorEntrega}>
              {e.nombre}
            </option>
          ))}
        </select>
      </label>
      <p role="status" className={`${resultado?.ok ? "text-[#375518]" : "text-[#9b2c1f]"}`}>
        {guardando ? "" : resultado?.mensaje}
      </p>
    </div>
  );
}

/** Copia nombre, dirección y teléfono para la guía de envío. */
export function CopiarDireccion({ texto }: { texto: string }) {
  const [mensaje, setMensaje] = useState("Copiar datos de envío");
  return (
    <button
      type="button"
      onClick={() =>
        navigator.clipboard.writeText(texto).then(
          () => setMensaje("Copiado"),
          () => setMensaje("No se pudo copiar"),
        )
      }
      className="etiqueta enlace min-h-11"
    >
      <span role="status">{mensaje}</span>
    </button>
  );
}
