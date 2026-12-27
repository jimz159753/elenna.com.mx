import type { Metadata } from "next";
import { Suspense } from "react";
import { Foto } from "@/components/Foto";
import { textoAviso, type Aviso } from "@/lib/avisos";
import { conColor } from "@/lib/catalogo";
import { hayCorreo } from "@/lib/correo";
import { db } from "@/lib/db";
import { accesoCerrado, Navegacion, Nota } from "../Acceso";
import { marcarAvisado } from "../acciones";
import { Ajuste } from "./Ajuste";

export const metadata: Metadata = { title: "Inventario", robots: { index: false, follow: false } };

type ProductoInventario = {
  id: string; slug: string; nombre: string; color: string | null; imagen: string | null;
  existencias: number | null; activo: boolean;
};

/** Con esta cantidad o menos, el producto se marca para reponerlo. */
const POCAS = 3;

function Avisos({ avisos, producto: p }: { avisos: Aviso[]; producto: ProductoInventario }) {
  const disponible = p.activo && p.existencias !== 0;
  return (
    <div className="mt-6 border-t border-linea pt-4">
      <h3 className="text-xl">
        {avisos.length === 1 ? "1 persona espera" : `${avisos.length} personas esperan`} esta pieza
      </h3>
      <ul className="mt-2">
        {avisos.map((a) => {
          const texto = encodeURIComponent(textoAviso(p));
          const enlace =
            a.medio === "whatsapp"
              ? `https://wa.me/${a.contacto}?text=${texto}`
              : `mailto:${encodeURIComponent(a.contacto)}?subject=${encodeURIComponent(`${p.nombre} ya está disponible`)}&body=${texto}`;
          return (
            <li key={a.id} className="flex flex-wrap items-center gap-x-5 border-b border-linea py-1">
              <span className="min-w-0 flex-1 break-all">{a.medio === "whatsapp" ? `+${a.contacto}` : a.contacto}</span>
              {disponible && (
                <a href={enlace} target="_blank" rel="noreferrer" className="etiqueta enlace py-3">
                  {a.medio === "whatsapp" ? "Escribir por WhatsApp" : "Escribir correo"}
                </a>
              )}
              <form action={marcarAvisado}>
                <input type="hidden" name="id" value={a.id} />
                <button type="submit" className="etiqueta enlace py-3">
                  Quitar de la lista
                </button>
              </form>
            </li>
          );
        })}
      </ul>
      {!disponible && <p className="mt-2 text-base text-gris">Podrás escribirles cuando pongas piezas disponibles.</p>}
    </div>
  );
}

function Disponibles({ existencias: n }: { existencias: number | null }) {
  if (n === null) return <p className="text-xl text-gris">Sin límite</p>;
  return (
    <p>
      <span className="block text-3xl lining-nums tabular-nums">{n}</span>
      <span className={`etiqueta ${n <= POCAS ? "text-[#9b2c1f]" : "text-gris"}`}>
        {n === 0 ? "Agotado" : n <= POCAS ? "Quedan pocas" : "Disponibles"}
      </span>
    </p>
  );
}

async function Contenido() {
  const cierre = await accesoCerrado();
  if (cierre) return cierre;

  const [productos, avisos] = await Promise.all([
    db()<ProductoInventario[]>`
      select id, slug, nombre, color, imagen, existencias, activo from productos order by orden, id`,
    db()<Aviso[]>`
      select id, producto_id, medio, contacto, creado from avisos_existencia where avisado is null order by creado`,
  ]);
  const porReponer = productos.filter((p) => p.activo && p.existencias !== null && p.existencias <= POCAS).length;

  return (
    <>
      <Navegacion actual="/admin/inventario" />
      <Nota>
        Suma las piezas que te lleguen y resta las que vendas en persona. Las ventas en línea se descuentan solas.
        {avisos.some((a) => a.medio === "correo") &&
          !hayCorreo() &&
          " Los avisos por correo se mandan a mano hasta que conectes el envío automático."}
      </Nota>
      <p className="pt-3 text-gris">
        {porReponer === 0
          ? `Ningún producto visible tiene ${POCAS} piezas o menos.`
          : `${porReponer === 1 ? "1 producto visible tiene" : `${porReponer} productos visibles tienen`} ${POCAS} piezas o menos.`}
      </p>
      <ul className="mt-6 border-t border-tinta">
        {productos.map((p) => {
          const suyos = avisos.filter((a) => a.producto_id === p.id);
          return (
            <li key={p.id} className="border-b border-linea py-5">
              <div className="grid grid-cols-[4rem_1fr_auto] items-center gap-x-4 gap-y-3 md:grid-cols-[4rem_1fr_8rem_17rem] md:gap-x-6">
                <div className="relative aspect-[4/5] overflow-hidden bg-lienzo">
                  <Foto src={p.imagen} alt="" sizes="4rem" className="object-contain p-1" />
                </div>
                <h2 className="text-xl">
                  {conColor(p)}
                  {!p.activo && <span className="etiqueta block text-gris">Oculto</span>}
                </h2>
                <Disponibles existencias={p.existencias} />
                <div className="max-md:col-span-full">
                  <Ajuste id={p.id} nombre={conColor(p)} existencias={p.existencias} />
                </div>
              </div>
              {suyos.length > 0 && <Avisos avisos={suyos} producto={p} />}
            </li>
          );
        })}
      </ul>
    </>
  );
}

export default function Inventario() {
  return (
    <div className="mx-auto min-h-[60vh] max-w-5xl px-5 pb-14 lining-nums">
      <h1 className="titular pb-8 pt-12 text-5xl">Inventario</h1>
      <Suspense>
        <Contenido />
      </Suspense>
    </div>
  );
}
