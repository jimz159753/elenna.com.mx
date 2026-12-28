"use client";

import { useRef, useState, useTransition } from "react";
import { anularVentaEnPersona, registrarVentaEnPersona, type Resultado } from "../acciones";

const SIN_CONEXION = { ok: false, mensaje: "No hubo respuesta. Revisa la lista de ventas en persona antes de repetirlo." };

function Mensaje({ resultado }: { resultado: Resultado }) {
  return (
    <p role="status" className={resultado?.ok ? "font-medium text-[#375518]" : "text-[#9b2c1f]"}>
      {resultado?.mensaje}
    </p>
  );
}

/** Registra piezas vendidas fuera de la tienda en línea: las descuenta y las cuenta en Estadísticas. */
export function VentaEnPersona({ id, nombre, precio, existencias }: { id: string; nombre: string; precio: number; existencias: number | null }) {
  const [resultado, setResultado] = useState<Resultado>(null);
  const [guardando, guardar] = useTransition();
  const desplegable = useRef<HTMLDetailsElement>(null);
  return (
    <div>
      {existencias !== 0 && (
        <details ref={desplegable}>
          <summary className="etiqueta enlace py-3.5">Registrar venta en persona</summary>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const formulario = e.currentTarget;
              const datos = new FormData(formulario);
              guardar(async () => {
                const r = await registrarVentaEnPersona(datos).catch(() => SIN_CONEXION);
                setResultado(r);
                if (!r?.ok) return;
                formulario.reset();
                if (desplegable.current) desplegable.current.open = false;
              });
            }}
            className="grid grid-cols-[4rem_1fr] gap-x-2 gap-y-3 pb-3"
          >
            <input type="hidden" name="id" value={id} />
            <label>
              <span className="etiqueta block pb-1 text-gris">Piezas</span>
              <input
                name="piezas"
                type="number"
                inputMode="numeric"
                required
                min={1}
                max={existencias ?? 999999}
                step={1}
                defaultValue={1}
                aria-label={`Piezas de ${nombre} vendidas en persona`}
                className="campo"
              />
            </label>
            <label>
              <span className="etiqueta block pb-1 text-gris">Precio por pieza</span>
              <input
                name="precio"
                required
                inputMode="decimal"
                defaultValue={(precio / 100).toFixed(2)}
                aria-label={`Precio en pesos de cada pieza de ${nombre}`}
                className="campo"
              />
            </label>
            <button type="submit" disabled={guardando} className="etiqueta boton col-span-full">
              {guardando ? "Registrando" : "Registrar venta"}
            </button>
          </form>
        </details>
      )}
      <Mensaje resultado={guardando ? null : resultado} />
    </div>
  );
}

/** Anula una venta registrada por error; pide confirmarlo con un segundo toque. */
export function AnularVenta({ id, nombre }: { id: string; nombre: string }) {
  const [confirmar, setConfirmar] = useState(false);
  const [resultado, setResultado] = useState<Resultado>(null);
  const [anulando, anular] = useTransition();
  return (
    <div>
      <button
        type="button"
        disabled={anulando}
        aria-label={`${confirmar ? "Confirmar que anulas" : "Anular"} la venta de ${nombre}`}
        onBlur={() => setConfirmar(false)}
        onClick={() => {
          if (!confirmar) return setConfirmar(true);
          setConfirmar(false);
          anular(async () => setResultado(await anularVentaEnPersona(id).catch(() => SIN_CONEXION)));
        }}
        className={`etiqueta enlace min-h-11 ${confirmar ? "text-[#9b2c1f]" : ""}`}
      >
        {anulando ? "Anulando" : confirmar ? "¿Anular venta?" : "Anular"}
      </button>
      {!resultado?.ok && <Mensaje resultado={resultado} />}
    </div>
  );
}
