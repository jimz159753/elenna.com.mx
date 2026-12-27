"use client";

import Link from "next/link";
import { startTransition, useActionState, useId, useState } from "react";
import { colores, conColor, tipos, type Coleccion } from "@/lib/catalogo";
import { entrar, guardarProducto } from "./acciones";
import { Insignia } from "./Insignia";

export type ProductoEditable = {
  id: string;
  slug: string;
  nombre: string;
  precio: number;
  coleccion: Coleccion;
  tipo: string | null;
  color: string | null;
  descripcion: string;
  detalles: string[];
  tallas: string[] | null;
  existencias: number | null;
  activo: boolean;
};

export function Entrada() {
  const [resultado, enviar, enviando] = useActionState(entrar, null);
  return (
    <form action={enviar} className="max-w-sm">
      <label htmlFor="clave" className="etiqueta text-gris">
        Clave del panel
      </label>
      <input id="clave" name="clave" type="password" required autoComplete="current-password" className="campo" />
      <p role="alert" className="pt-2 text-base text-[#9b2c1f]">
        {resultado?.mensaje}
      </p>
      <button type="submit" disabled={enviando} className="etiqueta boton mt-4 w-full">
        Entrar
      </button>
    </form>
  );
}

function Campo({ nombre, ancho, children }: { nombre: string; ancho?: string; children: React.ReactNode }) {
  return (
    <label className={`block ${ancho ?? ""}`}>
      <span className="etiqueta block pb-1.5 text-gris">{nombre}</span>
      {children}
    </label>
  );
}

export function EditorProducto({ producto: p }: { producto?: ProductoEditable }) {
  const [resultado, guardar, guardando] = useActionState(guardarProducto, null);
  const [coleccion, setColeccion] = useState<Coleccion>(p?.coleccion ?? "bolsas");
  const titulo = useId();

  return (
    <form
      aria-labelledby={titulo}
      // Con onSubmit, React no borra lo escrito si hay un error.
      onSubmit={(e) => {
        e.preventDefault();
        const datos = new FormData(e.currentTarget);
        startTransition(() => guardar(datos));
      }}
      className="grid grid-cols-2 gap-x-6 gap-y-5 lg:grid-cols-6"
    >
      <h2 id={titulo} className="col-span-full flex flex-wrap items-center gap-2 text-lg font-semibold">
        {p ? conColor(p) : "Producto nuevo"}
        {p?.existencias === 0 && <Insignia tono="rojo">Agotado</Insignia>}
        {p && !p.activo && <Insignia tono="gris">Oculto</Insignia>}
      </h2>
      {p && <input type="hidden" name="id" value={p.id} />}
      <Campo nombre="Nombre" ancho="col-span-2">
        <input name="nombre" required maxLength={200} defaultValue={p?.nombre} className="campo" />
      </Campo>
      <Campo nombre="Precio en pesos" ancho="lg:col-span-2">
        <input
          name="precio"
          required
          inputMode="decimal"
          defaultValue={p && (p.precio / 100).toFixed(2)}
          className="campo"
        />
      </Campo>
      {p ? (
        <div className="lg:col-span-2">
          <span className="etiqueta block text-gris">Disponibles</span>
          <p className="flex flex-wrap items-center gap-x-4 text-base">
            <strong className="font-semibold">{p.existencias ?? "Sin límite"}</strong>
            <Link href="/admin/inventario" className="etiqueta enlace py-3">
              Ir a Inventario
            </Link>
          </p>
        </div>
      ) : (
        <Campo nombre="Cantidad inicial" ancho="lg:col-span-2">
          <input
            name="existencias"
            type="number"
            min={0}
            step={1}
            placeholder="Sin límite"
            className="campo placeholder:text-gris"
          />
        </Campo>
      )}
      <details className="col-span-full">
        <summary className="etiqueta enlace py-3.5">Descripción, color, tallas y categoría</summary>
        <div className="grid grid-cols-2 gap-x-6 gap-y-5 pt-4 lg:grid-cols-4">
          <Campo nombre="Colección">
            <select
              name="coleccion"
              value={coleccion}
              onChange={(e) => setColeccion(e.target.value as Coleccion)}
              className="campo"
            >
              <option value="bolsas">Bolsas de piel</option>
              <option value="ropa">Ropa de lino</option>
            </select>
          </Campo>
          <Campo nombre="Categoría">
            <select key={coleccion} name="tipo" defaultValue={p?.tipo ?? ""} className="campo">
              <option value="">Sin categoría</option>
              {tipos[coleccion].map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nombre}
                </option>
              ))}
            </select>
          </Campo>
          <Campo nombre="Color">
            <select name="color" defaultValue={p?.color ?? ""} className="campo">
              <option value="">Sin color</option>
              {Object.entries(colores).map(([id, c]) => (
                <option key={id} value={id}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </Campo>
          <Campo nombre="Tallas, separadas por comas">
            <input name="tallas" defaultValue={p?.tallas?.join(", ")} placeholder="Sin tallas" className="campo placeholder:text-gris" />
          </Campo>
          <Campo nombre="Descripción" ancho="col-span-2">
            <textarea name="descripcion" rows={4} maxLength={3000} defaultValue={p?.descripcion} className="campo" />
          </Campo>
          <Campo nombre="Detalles, uno por línea" ancho="col-span-2">
            <textarea name="detalles" rows={4} maxLength={3000} defaultValue={p?.detalles.join("\n")} className="campo" />
          </Campo>
        </div>
      </details>
      <div className="col-span-full flex flex-wrap items-center gap-x-8 gap-y-3">
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" name="activo" defaultChecked={p?.activo ?? true} className="size-4 accent-tinta" />
          Visible en la tienda
        </label>
        <button type="submit" disabled={guardando} className="etiqueta boton">
          {guardando ? "Guardando" : p ? "Guardar" : "Agregar"}
        </button>
        <p role="status" className={resultado?.ok ? "text-olivo" : "text-[#9b2c1f]"}>
          {!guardando && resultado?.mensaje}
        </p>
      </div>
    </form>
  );
}
