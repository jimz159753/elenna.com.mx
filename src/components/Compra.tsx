"use client";

import { useState } from "react";
import { nombreCompleto, type Producto } from "@/lib/catalogo";
import { agregar } from "@/lib/tienda";
import { BotonFavorito } from "./BotonFavorito";
import { FormularioAviso } from "./FormularioAviso";

const POCAS = 5;

export function Compra({ producto: p }: { producto: Producto }) {
  const [talla, setTalla] = useState<string | null>(null);
  const [falta, setFalta] = useState(false);

  if (p.agotado) return <FormularioAviso key={p.slug} slug={p.slug} nombre={nombreCompleto(p)} />;

  return (
    <div>
      {p.tallas && (
        <fieldset className="mb-4">
          <legend className="mb-2">Talla</legend>
          <div className="grid grid-cols-5 gap-1.5">
            {p.tallas.map((t) => (
              <label
                key={t}
                className="etiqueta flex h-11 cursor-pointer items-center justify-center border border-linea has-checked:border-tinta has-checked:bg-tinta has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
              >
                <input
                  type="radio"
                  name="talla"
                  value={t}
                  checked={talla === t}
                  onChange={() => {
                    setTalla(t);
                    setFalta(false);
                  }}
                  className="sr-only"
                />
                {t}
              </label>
            ))}
          </div>
          <p role="alert" className="text-base text-[#9b2c1f]">
            {falta && <span className="block pt-2">Elige una talla para continuar.</span>}
          </p>
        </fieldset>
      )}
      <p className="mb-3 text-olivo">
        {p.existencias === null || p.existencias > POCAS
          ? "Disponible"
          : p.existencias === 1
            ? "Queda 1 pieza"
            : `Quedan ${p.existencias} piezas`}
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => (p.tallas && !talla ? setFalta(true) : agregar(p, talla))}
          className="etiqueta boton flex-1"
        >
          Agregar a la bolsa
        </button>
        <BotonFavorito
          slug={p.slug}
          nombre={nombreCompleto(p)}
          className="w-12 border border-linea"
        />
      </div>
    </div>
  );
}
