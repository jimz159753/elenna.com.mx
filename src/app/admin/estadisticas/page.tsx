import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { conColor } from "@/lib/catalogo";
import { pesos } from "@/lib/sitio";
import { leerVentas, periodos, type Periodo } from "@/lib/ventas";
import { accesoCerrado, Navegacion } from "../Acceso";
import { Insignia } from "../Insignia";
import { Grafica } from "./Grafica";

export const metadata: Metadata = { title: "Estadísticas", robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ periodo?: string | string[]; pruebas?: string | string[] }> };

function Cifra({ nombre, valor, nota }: { nombre: string; valor: string; nota?: string }) {
  return (
    <div className="border-l-4 border-olivo bg-arena/45 px-4 py-3.5">
      <dt className="etiqueta text-tinta/75">{nombre}</dt>
      <dd className="pt-1 text-2xl font-semibold tabular-nums">{valor}</dd>
      {nota && <dd className="text-sm text-tinta/75">{nota}</dd>}
    </div>
  );
}

async function Contenido({ searchParams }: Props) {
  const cierre = await accesoCerrado();
  if (cierre) return cierre;

  const params = await searchParams;
  const pedido = String(params.periodo);
  const periodo = Object.hasOwn(periodos, pedido) ? (pedido as Periodo) : "30";
  const conPruebas = params.pruebas === "si";
  const enlace = (p: Periodo, pruebas: boolean) => `/admin/estadisticas?periodo=${p}${pruebas ? "&pruebas=si" : ""}`;
  const v = await leerVentas(periodo, conPruebas);
  const vendidos = v.productos.filter((p) => p.piezas > 0);
  const sinVentas = v.productos.filter((p) => p.activo && p.piezas === 0).length;

  return (
    <>
      <Navegacion actual="/admin/estadisticas" />
      <nav aria-label="Periodo" className="flex flex-wrap gap-2">
        {(Object.keys(periodos) as Periodo[]).map((p) => (
          <Link
            key={p}
            href={enlace(p, conPruebas)}
            aria-current={p === periodo ? "true" : undefined}
            className="etiqueta flex min-h-11 items-center border border-linea bg-white px-3.5 transition-colors hover:border-tinta aria-[current]:border-tinta aria-[current]:bg-tinta aria-[current]:text-white"
          >
            {periodos[p].nombre}
          </Link>
        ))}
      </nav>
      {v.pruebas > 0 && (
        <p className="pt-2 text-gris">
          {conPruebas
            ? `Las cifras incluyen pedidos de prueba: ${v.pruebas}. `
            : `Pedidos de prueba que no se cuentan: ${v.pruebas}. `}
          <Link href={enlace(periodo, !conPruebas)} className="enlace inline-block py-2.5 text-tinta">
            {conPruebas ? "Quitarlos" : "Incluirlos"}
          </Link>
        </p>
      )}

      <dl className="grid grid-cols-2 gap-3 pt-5 max-sm:[&>:first-child]:col-span-full sm:grid-cols-3">
        <Cifra nombre="Vendido" valor={pesos(v.importe)} nota="Sin contar envíos" />
        <Cifra
          nombre="Piezas vendidas"
          valor={String(v.piezas)}
          nota={v.piezasEnPersona > 0 ? `En línea: ${v.piezas - v.piezasEnPersona}. En persona: ${v.piezasEnPersona}` : undefined}
        />
        <Cifra nombre="Pedidos en línea pagados" valor={String(v.totalPedidos)} />
      </dl>

      <Grafica serie={v.serie} detalle={v.detalle} periodo={periodo} />

      <section className="mt-4 border border-linea bg-white p-4 sm:p-6">
        <h2 className="text-lg font-semibold">Lo más vendido</h2>
        {vendidos.length === 0 ? (
          <p className="pt-3 text-gris">Todavía no hay ventas en este periodo.</p>
        ) : (
          <>
            <table className="mt-4 w-full text-left">
              <thead>
                <tr className="etiqueta border-b border-tinta text-gris">
                  <th scope="col" className="py-3 pr-4 font-medium">Producto</th>
                  <th scope="col" className="py-3 pr-4 text-right font-medium">Piezas</th>
                  <th scope="col" className="py-3 text-right font-medium">Importe</th>
                </tr>
              </thead>
              <tbody>
                {vendidos.map((p) => (
                  <tr key={p.id} className="border-b border-linea align-top">
                    <th scope="row" className="py-3 pr-4 font-medium">
                      <span className="mr-2">{conColor(p)}</span>
                      {!p.activo && <Insignia tono="gris">Oculto</Insignia>}
                    </th>
                    <td className="py-3 pr-4 text-right tabular-nums">{p.piezas}</td>
                    <td className="py-3 text-right font-semibold tabular-nums">{pesos(p.importe)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {sinVentas > 0 && (
              <p className="pt-3 text-gris">
                {sinVentas === 1 ? "1 producto visible no tuvo" : `${sinVentas} productos visibles no tuvieron`} ventas en
                este periodo.
              </p>
            )}
          </>
        )}
      </section>
    </>
  );
}

export default function Estadisticas({ searchParams }: Props) {
  return (
    <>
      <h1 className="titular pb-6 pt-10 text-5xl">Estadísticas</h1>
      <Suspense>
        <Contenido searchParams={searchParams} />
      </Suspense>
    </>
  );
}
