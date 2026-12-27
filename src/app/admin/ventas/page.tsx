import type { Metadata } from "next";
import Link from "next/link";
import { Fragment, Suspense } from "react";
import { conColor } from "@/lib/catalogo";
import { entregas, esEntrega, type Entrega } from "@/lib/entregas";
import { normalizarContacto } from "@/lib/avisos";
import { pesos } from "@/lib/sitio";
import { leerPedidos, leerVentas, MAX_PEDIDOS, periodos, type PedidoVendido, type Periodo } from "@/lib/ventas";
import { accesoCerrado, Navegacion } from "../Acceso";
import { Grafica } from "./Grafica";
import { CopiarDireccion, EstatusEntrega } from "./Pedido";

export const metadata: Metadata = { title: "Ventas", robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ periodo?: string | string[]; pruebas?: string | string[]; envio?: string | string[] }> };

const fechaHora = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Mexico_City" });
function Cifra({ nombre, valor, nota }: { nombre: string; valor: string; nota?: string }) {
  return (
    <div className="border-t border-tinta pt-3">
      <dt className="etiqueta text-gris">{nombre}</dt>
      <dd className="pt-1 text-3xl">{valor}</dd>
      {nota && <dd className="text-base text-gris">{nota}</dd>}
    </div>
  );
}

function Venta({ pedido: p }: { pedido: PedidoVendido }) {
  const cliente = `${p.nombre} ${p.apellidos}`;
  const direccion = [p.calle, p.interior, `${p.colonia}, C.P. ${p.cp}`, `${p.ciudad}, ${p.estado_mx}`].filter(Boolean);
  const whatsapp = normalizarContacto("whatsapp", p.telefono);
  return (
    <li className="border-b border-linea py-5">
      <div className="grid gap-x-6 gap-y-3 md:grid-cols-[1fr_1.2fr_7rem_12rem]">
        <div>
          <h3 className="text-xl">
            Pedido {p.numero}
            {p.prueba && <span className="etiqueta ml-3 text-gris">Prueba</span>}
          </h3>
          <p className="text-base text-gris">{fechaHora.format(p.pagado)}</p>
        </div>
        <div className="min-w-0 break-words">
          {p.lineas.map((l, i) => (
            <p key={i}>
              {l.cantidad} × {conColor(l)}
              {l.talla && `, talla ${l.talla}`}
            </p>
          ))}
          <p className="text-base text-gris">{cliente}</p>
        </div>
        <p className="lining-nums tabular-nums md:text-right">
          {pesos(p.total)}
          <span className="block text-base text-gris">Con envío</span>
        </p>
        {p.estado === "pagado" ? (
          <EstatusEntrega id={p.id} numero={p.numero} entrega={p.entrega} />
        ) : (
          <p className="etiqueta pt-1 text-[#9b2c1f]">Reembolsado: no lo envíes</p>
        )}
      </div>
      <details className="mt-1">
        <summary className="etiqueta enlace py-3.5">Datos del comprador</summary>
        <div className="grid gap-x-6 gap-y-6 pb-2 pt-2 md:grid-cols-3">
          <div className="min-w-0 break-words">
            <h4 className="etiqueta text-gris">Contacto</h4>
            <p className="pt-1">{cliente}</p>
            <p>
              <a href={`mailto:${encodeURIComponent(p.correo)}`} className="enlace inline-block py-2">
                {p.correo}
              </a>
            </p>
            <p>
              <a href={`tel:${p.telefono.replace(/[^\d+]/g, "")}`} className="enlace inline-block py-2">
                {p.telefono}
              </a>
            </p>
            {whatsapp && (
              <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer" className="etiqueta enlace inline-block py-3.5">
                Escribir por WhatsApp
              </a>
            )}
          </div>
          <div className="min-w-0 break-words">
            <h4 className="etiqueta text-gris">Dirección de envío</h4>
            <div className="pt-1">
              {direccion.map((d, i) => (
                <p key={i}>{d}</p>
              ))}
            </div>
            <CopiarDireccion texto={[cliente, ...direccion, `Tel. ${p.telefono}`].join("\n")} />
          </div>
          <div>
            <h4 className="etiqueta text-gris">Pago</h4>
            <dl className="grid grid-cols-[1fr_auto] gap-x-4 pt-1 tabular-nums lining-nums">
              {p.lineas.map((l, i) => (
                <Fragment key={i}>
                  <dt>
                    {l.cantidad} × {conColor(l)}
                  </dt>
                  <dd className="text-right">{pesos(l.precio * l.cantidad)}</dd>
                </Fragment>
              ))}
              <dt>Envío</dt>
              <dd className="text-right">{p.envio ? pesos(p.envio) : "Gratis"}</dd>
              <dt className="mt-1 border-t border-linea pt-1">Total</dt>
              <dd className="mt-1 border-t border-linea pt-1 text-right">{pesos(p.total)}</dd>
            </dl>
          </div>
        </div>
      </details>
    </li>
  );
}

async function Contenido({ searchParams }: Props) {
  const cierre = await accesoCerrado();
  if (cierre) return cierre;

  const params = await searchParams;
  const pedido = String(params.periodo);
  const periodo = Object.hasOwn(periodos, pedido) ? (pedido as Periodo) : "30";
  const conPruebas = params.pruebas === "si";
  const entrega = esEntrega(params.envio) ? params.envio : null;
  const enlace = (p: Periodo, pruebas: boolean, envio: Entrega | null = entrega) =>
    `/admin/ventas?periodo=${p}${pruebas ? "&pruebas=si" : ""}${envio ? `&envio=${envio}` : ""}`;
  const [v, { pedidos, cuentas }] = await Promise.all([leerVentas(periodo, conPruebas), leerPedidos(entrega, conPruebas)]);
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

      <section className="py-14">
        <h2 className="text-3xl">Últimas ventas</h2>
        <p className="max-w-2xl pt-2 text-gris">
          Pedidos de cualquier fecha. Cambia el estatus conforme avances con cada envío; al cliente no se le avisa.
        </p>
        <nav aria-label="Estatus del envío" className="flex flex-wrap gap-x-5 pt-2 sm:gap-x-6">
          {([null, ...Object.keys(entregas)] as (Entrega | null)[]).map((e) => (
            <Link
              key={e ?? "todos"}
              href={enlace(periodo, conPruebas, e)}
              scroll={false}
              aria-current={e === entrega ? "true" : undefined}
              className="etiqueta flex min-h-11 items-center text-gris underline-offset-4 aria-[current]:text-tinta aria-[current]:underline"
            >
              {e ? `${entregas[e].lista} (${cuentas[e] ?? 0})` : "Todos"}
            </Link>
          ))}
        </nav>
        {pedidos.length === 0 ? (
          <p className="pt-3 text-gris">
            {entrega ? "No hay pedidos con este estatus." : "Aquí aparecerán los pedidos pagados."}
          </p>
        ) : (
          <ul className="mt-2 border-t border-tinta">
            {pedidos.map((p) => (
              <Venta key={p.id} pedido={p} />
            ))}
          </ul>
        )}
        {pedidos.length === MAX_PEDIDOS && (
          <p className="pt-3 text-base text-gris">Se muestran {MAX_PEDIDOS} pedidos como máximo.</p>
        )}
      </section>
    </>
  );
}

export default function Ventas({ searchParams }: Props) {
  return (
    <div className="mx-auto min-h-[60vh] max-w-5xl px-5 lining-nums">
      <h1 className="titular pb-8 pt-12 text-5xl">Ventas</h1>
      <Suspense>
        <Contenido searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
