"use client";

import Link from "next/link";
import { Suspense } from "react";
import { precio, sitio } from "@/lib/sitio";
import {
  cambiarCantidad,
  cerrarBolsa,
  MAX_POR_LINEA,
  useBolsa,
  useBolsaAbierta,
  type LineaConProducto,
} from "@/lib/tienda";
import { Foto } from "./Foto";
import { Cerrar } from "./Iconos";
import { Panel } from "./Panel";

function Linea({ l }: { l: LineaConProducto }) {
  const { producto: p, slug, talla, cantidad } = l;
  const quedan = p.existencias ?? Infinity;
  return (
    <li data-entra className="flex gap-4 border-b border-linea py-5">
      <Link href={`/producto/${slug}`} onClick={cerrarBolsa} className="relative aspect-[4/5] w-24 shrink-0 bg-lienzo">
        <Foto src={p.imagen} alt="" sizes="96px" className="object-contain p-1" />
      </Link>
      <div className="etiqueta flex min-w-0 flex-1 flex-col">
        <div className="flex justify-between gap-3">
          <Link href={`/producto/${slug}`} onClick={cerrarBolsa}>
            {p.nombre}
          </Link>
          <span className="shrink-0 font-semibold">{precio(p.precio * cantidad)}</span>
        </div>
        <p className="text-gris">{p.edicion}</p>
        {talla && <p className="text-gris">Talla {talla}</p>}
        {cantidad > quedan && (
          <p className="text-[#9b2c1f]">{p.agotado ? "Agotada" : `Solo quedan ${quedan}`}</p>
        )}
        <div className="mt-auto flex items-center justify-between pt-3">
          <div className="flex items-center border border-linea">
            <button
              type="button"
              aria-label={`Quitar una pieza de ${p.nombre}`}
              onClick={() => cambiarCantidad(slug, talla, cantidad - 1)}
              className="size-10"
            >
              −
            </button>
            <span className="w-6 text-center">{cantidad}</span>
            <button
              type="button"
              aria-label={`Agregar una pieza de ${p.nombre}`}
              disabled={cantidad >= Math.min(MAX_POR_LINEA, quedan)}
              onClick={() => cambiarCantidad(slug, talla, cantidad + 1)}
              className="size-10 disabled:opacity-30"
            >
              +
            </button>
          </div>
          <button type="button" onClick={() => cambiarCantidad(slug, talla, 0)} className="etiqueta enlace py-2">
            Eliminar
          </button>
        </div>
      </div>
    </li>
  );
}

function Contenido() {
  const { lineas, piezas, subtotal, faltan } = useBolsa();
  const falta = sitio.envio.gratisDesde - subtotal;

  return (
    <div className="flex h-full flex-col px-5">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-linea">
        <h2 className="text-2xl">Tu bolsa ({piezas})</h2>
        <button type="button" aria-label="Cerrar bolsa" onClick={cerrarBolsa} className="-mr-2 p-2">
          <Cerrar />
        </button>
      </div>
      {lineas.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
          <p className="text-2xl">Tu bolsa está vacía</p>
          <Link href="/coleccion/todo" onClick={cerrarBolsa} className="etiqueta boton">
            Descubrir la colección
          </Link>
        </div>
      ) : (
        <>
          <ul className="flex-1 overflow-y-auto">
            {lineas.map((l) => (
              <Linea key={`${l.slug}-${l.talla}`} l={l} />
            ))}
          </ul>
          <div className="shrink-0 border-t border-linea pb-6 pt-4">
            <p className="mb-3 text-gris">
              {falta > 0 ? `Te faltan ${precio(falta)} para el envío gratis.` : "Tu envío es gratis."}
            </p>
            <p className="etiqueta mb-4 flex justify-between">
              <span>Subtotal</span>
              <span className="font-semibold">{precio(subtotal)}</span>
            </p>
            {faltan ? (
              <p role="status" className="text-[#9b2c1f]">
                Ya no quedan suficientes piezas de algo en tu bolsa. Ajusta la cantidad o elimínalo para continuar.
              </p>
            ) : (
              <Link href="/checkout" onClick={cerrarBolsa} className="etiqueta boton">
                Finalizar compra
              </Link>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function PanelBolsa() {
  const abierta = useBolsaAbierta();
  return (
    <Panel abierto={abierta} alCerrar={cerrarBolsa} lado="derecha" etiqueta="Bolsa de compra">
      <Suspense>
        <Contenido />
      </Suspense>
    </Panel>
  );
}
