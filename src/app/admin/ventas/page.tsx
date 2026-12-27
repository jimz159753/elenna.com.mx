import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { conColor } from "@/lib/catalogo";
import { pesos } from "@/lib/sitio";
import { leerVentas, periodos, type Periodo } from "@/lib/ventas";
import { accesoCerrado, Navegacion } from "../Acceso";
import { Grafica } from "./Grafica";

export const metadata: Metadata = { title: "Ventas", robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ periodo?: string | string[]; pruebas?: string | string[] }> };

function Cifra({ nombre, valor, nota }: { nombre: string; valor: string; nota?: string }) {
  return (
    <div className="border-t border-tinta pt-3">
      <dt className="etiqueta text-gris">{nombre}</dt>
      <dd className="pt-1 text-3xl">{valor}</dd>
      {nota && <dd className="text-base text-gris">{nota}</dd>}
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
  const enlace = (p: Periodo, pruebas: boolean) => `/admin/ventas?periodo=${p}${pruebas ? "&pruebas=si" : ""}`;
  const v = await leerVentas(periodo, conPruebas);
  const vendidos = v.productos.filter((p) => p.piezas > 0);
  const sinVentas = v.productos.filter((p) => p.activo && p.piezas === 0).length;

  return (
    <>
      <Navegacion actual="/admin/ventas" />
      <nav aria-label="Periodo" className="flex flex-wrap gap-x-5 sm:gap-x-6">
        {(Object.keys(periodos) as Periodo[]).map((p) => (
          <Link
            key={p}
            href={enlace(p, conPruebas)}
            aria-current={p === periodo ? "true" : undefined}
            className="etiqueta flex min-h-11 items-center text-gris underline-offset-4 aria-[current]:text-tinta aria-[current]:underline"
          >
            {periodos[p].nombre}
          </Link>
        ))}
      </nav>
      {v.pruebas > 0 && (
        <p className="pt-2 text-base text-gris">
          {conPruebas
            ? `Las cifras incluyen pedidos de prueba: ${v.pruebas}. `
            : `Pedidos de prueba que no se cuentan: ${v.pruebas}. `}
          <Link href={enlace(periodo, !conPruebas)} className="enlace inline-block py-2.5 text-tinta">
            {conPruebas ? "Quitarlos" : "Incluirlos"}
          </Link>
        </p>
      )}

      <dl className="grid grid-cols-2 gap-x-6 gap-y-8 pt-6 max-sm:[&>:first-child]:col-span-full sm:grid-cols-3">
        <Cifra nombre="Vendido" valor={pesos(v.importe)} nota="Sin contar envíos" />
        <Cifra nombre="Piezas vendidas" valor={String(v.piezas)} />
        <Cifra nombre="Pedidos pagados" valor={String(v.totalPedidos)} />
      </dl>

      <Grafica serie={v.serie} periodo={periodo} />

      <section className="pt-14">
        <h2 className="text-3xl">Lo más vendido</h2>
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
                    <th scope="row" className="py-4 pr-4 text-xl font-normal">
                      {conColor(p)}
                      {!p.activo && <span className="etiqueta ml-3 text-gris">Oculto</span>}
                    </th>
                    <td className="py-4 pr-4 text-right lining-nums tabular-nums">{p.piezas}</td>
                    <td className="py-4 text-right lining-nums tabular-nums">{pesos(p.importe)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {sinVentas > 0 && (
              <p className="pt-3 text-base text-gris">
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

export default function Ventas({ searchParams }: Props) {
  return (
    <div className="mx-auto min-h-[60vh] max-w-5xl px-5 pb-14 lining-nums">
      <h1 className="titular pb-8 pt-12 text-5xl">Ventas</h1>
      <Suspense>
        <Contenido searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
