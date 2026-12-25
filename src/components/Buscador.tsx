"use client";

import { Suspense, useDeferredValue, useState } from "react";
import { principales, type Producto } from "@/lib/catalogo";
import { useCatalogo } from "./CatalogoProvider";
import { Cerrar } from "./Iconos";
import { Panel } from "./Panel";
import { Tarjeta } from "./Tarjeta";

const normalizar = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");

const textoDe = (p: Producto) =>
  normalizar(`${p.nombre} ${p.edicion} ${p.coleccion === "bolsas" ? "bolsa bolsas" : "ropa"} ${p.descripcion}`);

function Resultados({ texto, alCerrar }: { texto: string; alCerrar: () => void }) {
  const productos = useCatalogo();
  const palabras = normalizar(texto).split(/\s+/).filter(Boolean);
  const resultados = palabras.length
    ? productos.filter((p) => palabras.every((w) => textoDe(p).includes(w)))
    : principales(productos).slice(0, 4);
  return (
    <>
      <p role="status" className="etiqueta mb-4 mt-8 text-gris">
        {!palabras.length
          ? "Para empezar"
          : resultados.length
            ? `${resultados.length} ${resultados.length === 1 ? "resultado" : "resultados"}`
            : "No encontramos nada con esas palabras. Prueba con un color o un tipo de prenda."}
      </p>
      <ul className="grid grid-cols-2 gap-x-2.5 gap-y-8 md:grid-cols-4">
        {resultados.slice(0, 8).map((p) => (
          <li key={p.slug} onClick={(e) => (e.target as Element).closest("a") && alCerrar()}>
            <Tarjeta producto={p} />
          </li>
        ))}
      </ul>
    </>
  );
}

export function Buscador({ abierto, alCerrar }: { abierto: boolean; alCerrar: () => void }) {
  const [texto, setTexto] = useState("");
  const diferido = useDeferredValue(texto);

  return (
    <Panel abierto={abierto} alCerrar={alCerrar} lado="arriba" etiqueta="Buscar">
      <div className="px-4 pb-10 pt-6 lg:px-10">
        <div className="mx-auto flex max-w-3xl items-center gap-4 border-b border-tinta">
          <input
            autoFocus
            type="search"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            aria-label="Buscar productos"
            placeholder="¿Qué estás buscando?"
            className="min-w-0 flex-1 bg-transparent py-3 text-2xl outline-none placeholder:text-gris lg:text-3xl"
          />
          <button type="button" aria-label="Cerrar búsqueda" onClick={alCerrar} className="p-2">
            <Cerrar />
          </button>
        </div>
        <Suspense fallback={<div className="min-h-80" />}>
          <Resultados texto={diferido} alCerrar={alCerrar} />
        </Suspense>
      </div>
    </Panel>
  );
}
