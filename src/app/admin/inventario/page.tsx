import type { Metadata } from "next";
import { Suspense } from "react";
import { Foto } from "@/components/Foto";
import { apartadas } from "@/lib/apartados";
import { textoAviso, type Aviso } from "@/lib/avisos";
import { conColor } from "@/lib/catalogo";
import { hayCorreo } from "@/lib/correo";
import { db } from "@/lib/db";
import { pesos } from "@/lib/sitio";
import { leerVentasEnPersona, MAX_EN_PERSONA } from "@/lib/ventas";
import { accesoCerrado, Navegacion, Nota } from "../Acceso";
import { marcarAvisado } from "../acciones";
import { Insignia } from "../Insignia";
import { Ajuste } from "./Ajuste";
import { AnularVenta, VentaEnPersona } from "./VentaEnPersona";

export const metadata: Metadata = { title: "Inventario", robots: { index: false, follow: false } };

type ProductoInventario = {
  id: string; slug: string; nombre: string; color: string | null; imagen: string | null;
  precio: number; existencias: number | null; apartadas: number; activo: boolean;
};

const fechaHora = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Mexico_City" });

/** Con esta cantidad o menos, el producto se marca para reponerlo. */
const POCAS = 3;

function Avisos({ avisos, producto: p }: { avisos: Aviso[]; producto: ProductoInventario }) {
  const disponible = p.activo && p.existencias !== 0;
  return (
    <div className="mt-6 border-t border-linea pt-4">
      <h3 className="font-semibold">
        {avisos.length === 1 ? "1 persona espera" : `${avisos.length} personas esperan`} esta pieza
      </h3>
      <ul className="mt-2">
        {avisos.map((a) => {
          const texto = encodeURIComponent(textoAviso(p));
          const enlace =
            a.medio === "whatsapp"
              ? `https://wa.me/${a.contacto}?text=${texto}`
              : `mailto:${encodeURIComponent(a.contacto)}?subject=${encodeURIComponent(`${conColor(p)} ya está disponible`)}&body=${texto}`;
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
      {!disponible && <p className="mt-2 text-gris">Podrás escribirles cuando pongas piezas disponibles.</p>}
    </div>
  );
}

function Disponibles({ existencias: n, apartadas }: { existencias: number | null; apartadas: number }) {
  if (n === null) return (
    <p>
      <Insignia tono="gris">Sin límite</Insignia>
    </p>
  );
  return (
    <p>
      <span className="block pb-1 text-3xl font-semibold leading-none tabular-nums">{n}</span>
      <Insignia tono={n === 0 ? "rojo" : n <= POCAS ? "naranja" : "verde"}>
        {n === 0 ? "Agotado" : n <= POCAS ? "Quedan pocas" : "Disponibles"}
      </Insignia>
      {apartadas > 0 && (
        <span className="block pt-1.5 text-sm text-gris">
          {apartadas === 1 ? "1 apartada, la están pagando" : `${apartadas} apartadas, las están pagando`}
        </span>
      )}
    </p>
  );
}

async function Contenido() {
  const cierre = await accesoCerrado();
  if (cierre) return cierre;

  const [productos, avisos, ventas] = await Promise.all([
    db()<ProductoInventario[]>`
      select id, slug, nombre, color, imagen, precio, existencias, ${apartadas()} as apartadas, activo from productos p order by orden, id`,
    db()<Aviso[]>`
      select id, producto_id, medio, contacto, creado from avisos_existencia where avisado is null order by creado`,
    leerVentasEnPersona(),
  ]);
  const porReponer = productos.filter((p) => p.activo && p.existencias !== null && p.existencias <= POCAS).length;

  return (
    <>
      <Navegacion actual="/admin/inventario" />
      <Nota>
        Corrige la cantidad cuando te lleguen piezas o si una se daña o se pierde. Las que vendas en persona regístralas como venta, para descontarlas y contarlas en Estadísticas. Las ventas en línea se descuentan solas, y una pieza queda apartada mientras la pagan.
        {avisos.some((a) => a.medio === "correo") &&
          !hayCorreo() &&
          " Los avisos por correo se mandan a mano hasta que conectes el envío automático."}
      </Nota>
      <p className="pt-3 text-gris">
        {porReponer === 0
          ? `Ningún producto visible tiene ${POCAS} piezas o menos.`
          : `${porReponer === 1 ? "1 producto visible tiene" : `${porReponer} productos visibles tienen`} ${POCAS} piezas o menos.`}
      </p>
      <ul className="mt-5 space-y-3">
        {productos.map((p) => {
          const suyos = avisos.filter((a) => a.producto_id === p.id);
          return (
            <li key={p.id} className="border border-linea bg-white p-4">
              <div className="grid grid-cols-[4rem_1fr_auto] items-center gap-x-4 gap-y-3 md:grid-cols-[4rem_1fr_9rem_18rem] md:gap-x-6">
                <div className="relative aspect-[4/5] overflow-hidden bg-lienzo">
                  <Foto src={p.imagen} alt="" sizes="4rem" className="object-contain p-1" />
                </div>
                <h2 className="text-base font-semibold">
                  <span className="mr-2">{conColor(p)}</span>
                  {!p.activo && <Insignia tono="gris">Oculto</Insignia>}
                </h2>
                <Disponibles existencias={p.existencias} apartadas={p.apartadas} />
                <div className="max-md:col-span-full">
                  <Ajuste id={p.id} nombre={conColor(p)} existencias={p.existencias} />
                  <VentaEnPersona id={p.id} nombre={conColor(p)} precio={p.precio} existencias={p.existencias} />
                </div>
              </div>
              {suyos.length > 0 && <Avisos avisos={suyos} producto={p} />}
            </li>
          );
        })}
      </ul>
      {ventas.length > 0 && (
        <section className="mt-8 border border-linea bg-white p-4 sm:p-6">
          <h2 className="text-lg font-semibold">Ventas en persona</h2>
          <p className="pt-1 text-gris">
            {ventas.length === MAX_EN_PERSONA && `Las ${MAX_EN_PERSONA} más recientes. `}Al anular una, sus piezas vuelven al inventario.
          </p>
          <ul className="mt-3">
            {ventas.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center gap-x-5 border-t border-linea py-1">
                <p className="min-w-0 flex-1 py-1.5">
                  <span className="font-medium">
                    {v.cantidad} × {conColor(v)}
                  </span>
                  <span className="block text-sm text-gris">{fechaHora.format(v.vendida)}</span>
                </p>
                <p className="font-semibold tabular-nums">{pesos(v.precio * v.cantidad)}</p>
                <AnularVenta id={v.id} nombre={conColor(v)} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export default function Inventario() {
  return (
    <>
      <h1 className="titular pb-6 pt-10 text-5xl">Inventario</h1>
      <Suspense>
        <Contenido />
      </Suspense>
    </>
  );
}
