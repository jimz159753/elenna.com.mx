"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { colecciones, colores, tiposCon, type Producto, type SlugColeccion } from "@/lib/catalogo";
import { Aparece } from "./Movimiento";
import { Panel } from "./Panel";
import { Cerrar } from "./Iconos";
import { Tarjeta } from "./Tarjeta";

const ORDENES = [
  { id: "", nombre: "Destacados" },
  { id: "menor", nombre: "Precio: de menor a mayor" },
  { id: "mayor", nombre: "Precio: de mayor a menor" },
];

function Rejilla({
  productos,
  editorial,
  amplia = false,
}: {
  productos: Producto[];
  editorial?: { src: string; alt: string };
  amplia?: boolean;
}) {
  const conFoto = editorial && !amplia && productos.length > 6;
  return (
    <ul
      className={`grid gap-x-2.5 gap-y-10 lg:gap-y-16 ${amplia ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-2 lg:grid-cols-4"}`}
    >
      {conFoto && (
        <Aparece as="li" efecto="cortina" className="relative col-span-2 row-span-2 aspect-[4/5] lg:col-start-3 lg:row-start-1 overflow-hidden bg-lienzo lg:aspect-auto">
          <Image src={editorial.src} alt={editorial.alt} fill sizes="(min-width: 64rem) 50vw, 100vw" loading="eager" className="object-cover" />
        </Aparece>
      )}
      {productos.map((p, i) => (
        <Aparece as="li" key={p.slug} retraso={(i % (amplia ? 2 : 4)) * 0.08}>
          <Tarjeta producto={p} eager={i < 4} sizes={amplia ? "(min-width: 64rem) 50vw, 100vw" : undefined} />
        </Aparece>
      ))}
    </ul>
  );
}

const opcion = "etiqueta border border-linea px-4 py-3 aria-pressed:border-tinta aria-pressed:bg-tinta aria-pressed:text-white";

type Props = { slug: SlugColeccion; productos: Producto[] };

function RejillaConFiltros({ slug, productos }: Props) {
  const { editorial } = colecciones[slug];
  const params = useSearchParams();
  const [panel, setPanel] = useState(false);
  const [amplia, setAmplia] = useState(false);

  const tiposDisponibles = [...tiposCon(productos, "bolsas"), ...tiposCon(productos, "ropa")];
  const coloresDisponibles = [...new Set(productos.flatMap((p) => (p.color && colores[p.color] ? [p.color] : [])))];
  const tipo = tiposDisponibles.find((t) => t.id === params.get("tipo"))?.id;
  const color = coloresDisponibles.find((c) => c === params.get("color"));
  const orden = params.get("orden") ?? "";
  const activos = [tipo, color, orden].filter(Boolean).length;

  const fijar = (clave: string, valor: string | undefined) => {
    const p = new URLSearchParams(params);
    if (valor) p.set(clave, valor);
    else p.delete(clave);
    window.history.replaceState(null, "", p.size ? `?${p}` : window.location.pathname);
  };
  const limpiar = () => window.history.replaceState(null, "", window.location.pathname);

  const filtrados = productos.filter((p) => (!tipo || p.tipo === tipo) && (!color || p.color === color));
  if (orden === "menor") filtrados.sort((a, b) => a.precio - b.precio);
  if (orden === "mayor") filtrados.sort((a, b) => b.precio - a.precio);

  return (
    <>
      <div className="etiqueta flex items-center justify-between border-t border-linea">
        <p role="status" className="text-gris">
          {filtrados.length} {filtrados.length === 1 ? "pieza" : "piezas"}
        </p>
        <div className="flex items-center gap-5">
          <button type="button" onClick={() => setPanel(true)} className="etiqueta py-4">
            Filtros{activos > 0 && ` (${activos})`}
          </button>
          <div className="flex" role="group" aria-label="Tamaño de la cuadrícula">
            {[false, true].map((grande) => (
              <button
                key={String(grande)}
                type="button"
                aria-pressed={amplia === grande}
                aria-label={grande ? "Vista amplia" : "Vista compacta"}
                onClick={() => setAmplia(grande)}
                className="p-2 text-tinta/35 aria-pressed:text-tinta"
              >
                <svg viewBox="0 0 12 12" className="size-3.5" fill="currentColor" aria-hidden>
                  {grande ? (
                    <path d="M0 0h12v12H0z" />
                  ) : (
                    <path d="M0 0h5v5H0zM7 0h5v5H7zM0 7h5v5H0zM7 7h5v5H7z" />
                  )}
                </svg>
              </button>
            ))}
          </div>
        </div>
      </div>

      {filtrados.length ? (
        <Rejilla productos={filtrados} editorial={activos ? undefined : editorial} amplia={amplia} />
      ) : (
        <div className="py-24 text-center">
          <p className="text-2xl">No hay piezas con esa combinación</p>
          <button type="button" onClick={limpiar} className="etiqueta enlace mt-4 p-2">
            Quitar filtros
          </button>
        </div>
      )}

      <Panel abierto={panel} alCerrar={() => setPanel(false)} lado="derecha" etiqueta="Filtros">
        <div className="flex min-h-full flex-col px-5 pb-6">
          <div className="flex h-16 items-center justify-between border-b border-linea">
            <h2 className="text-2xl">Filtros</h2>
            <button type="button" aria-label="Cerrar filtros" onClick={() => setPanel(false)} className="-mr-2 p-2">
              <Cerrar />
            </button>
          </div>
          {tiposDisponibles.length > 0 && <h3 className="mb-3 mt-6 text-xl">Categoría</h3>}
          <div className="flex flex-wrap gap-2">
            {tiposDisponibles.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={tipo === t.id}
                onClick={() => fijar("tipo", tipo === t.id ? undefined : t.id)}
                className={opcion}
              >
                {t.nombre}
              </button>
            ))}
          </div>
          {coloresDisponibles.length > 0 && <h3 className="mb-3 mt-8 text-xl">Color</h3>}
          <div className="flex flex-wrap gap-2">
            {coloresDisponibles.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={color === c}
                onClick={() => fijar("color", color === c ? undefined : c)}
                className={`${opcion} flex items-center gap-2`}
              >
                <span className="size-3.5 rounded-full ring-1 ring-tinta/15" style={{ background: colores[c].hex }} />
                {colores[c].nombre}
              </button>
            ))}
          </div>
          <h3 className="mb-3 mt-8 text-xl">Ordenar</h3>
          <div className="flex flex-wrap gap-2">
            {ORDENES.map((o) => (
              <button
                key={o.id}
                type="button"
                aria-pressed={orden === o.id}
                onClick={() => fijar("orden", o.id)}
                className={opcion}
              >
                {o.nombre}
              </button>
            ))}
          </div>
          <div className="mt-auto grid grid-cols-2 items-center gap-2 pt-10">
            <button type="button" onClick={limpiar} className="etiqueta enlace min-h-11">
              Quitar filtros
            </button>
            <button type="button" onClick={() => setPanel(false)} className="etiqueta boton">
              Ver {filtrados.length} {filtrados.length === 1 ? "pieza" : "piezas"}
            </button>
          </div>
        </div>
      </Panel>
    </>
  );
}

export function RejillaColeccion({ slug, productos }: Props) {
  return (
    <Suspense
      fallback={
        <div className="border-t border-linea pt-[3.1rem]">
          <Rejilla productos={productos} editorial={colecciones[slug].editorial} />
        </div>
      }
    >
      <RejillaConFiltros slug={slug} productos={productos} />
    </Suspense>
  );
}
