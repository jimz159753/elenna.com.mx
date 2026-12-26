import type { Metadata } from "next";
import Link from "next/link";
import { Fragment, Suspense } from "react";
import { colores } from "@/lib/catalogo";
import { entregas, esEntrega, type Entrega } from "@/lib/entregas";
import { normalizarContacto } from "@/lib/avisos";
import { precio } from "@/lib/sitio";
import { leerPedidos, leerVentas, MAX_PEDIDOS, periodos, type PedidoVendido, type Periodo, type VentaProducto } from "@/lib/ventas";
import { accesoCerrado, Navegacion } from "../Acceso";
import { Ajuste } from "./Ajuste";
import { CopiarDireccion, EstatusEntrega } from "./Pedido";

export const metadata: Metadata = { title: "Ventas e inventario", robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ periodo?: string | string[]; pruebas?: string | string[]; envio?: string | string[] }> };

/** Con esta cantidad o menos, el producto se marca para reponerlo. */
const POCAS = 3;

const conColor = (p: { nombre: string; color: string | null }) =>
  [p.nombre, p.color && (colores[p.color]?.nombre ?? p.color)].filter(Boolean).join(", ");
/** Sin "MXN", para que los importes quepan en una línea en el celular. */
const pesos = (centavos: number) => precio(centavos).replace(" MXN", "");
const piezas = (n: number) => (n === 1 ? "1 pieza" : `${n} piezas`);
const fechaHora = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Mexico_City" });
// Las fechas de la serie ya vienen en hora de México y sin hora: se leen y escriben en UTC.
const dia = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", timeZone: "UTC" });
const mes = new Intl.DateTimeFormat("es-MX", { month: "short", year: "numeric", timeZone: "UTC" });

function Cifra({ nombre, valor, nota }: { nombre: string; valor: string; nota?: string }) {
  return (
    <div className="border-t border-tinta pt-3">
      <dt className="etiqueta text-gris">{nombre}</dt>
      <dd className="pt-1 text-3xl">{valor}</dd>
      {nota && <dd className="text-base text-gris">{nota}</dd>}
    </div>
  );
}

function Grafica({ serie, periodo }: { serie: { inicio: string; piezas: number; importe: number }[]; periodo: Periodo }) {
  const { unidad, grupo } = periodos[periodo];
  const maximo = Math.max(...serie.map((s) => s.piezas));
  const nombrar = (inicio: string) => {
    const fecha = (unidad === "month" ? mes : dia).format(new Date(inicio));
    return unidad === "week" ? `Semana del ${fecha}` : fecha;
  };
  return (
    <figure className="pt-12">
      <figcaption className="text-2xl">Piezas vendidas por {grupo}</figcaption>
      {maximo === 0 ? (
        <p className="pt-3 text-gris">Todavía no hay ventas en este periodo.</p>
      ) : (
        <>
          <p className="etiqueta pt-4 text-gris">Máximo: {piezas(maximo)}</p>
          <ol className="mt-2 flex h-44 items-stretch border-b border-gris">
            {serie.map((s, i) => (
              <li
                key={s.inicio}
                tabIndex={0}
                aria-label={`${nombrar(s.inicio)}: ${piezas(s.piezas)}, ${pesos(s.importe)}`}
                className="group relative flex min-w-0 flex-1 items-end justify-center px-px hover:bg-lienzo focus:bg-lienzo"
              >
                {s.piezas > 0 && (
                  <span
                    className="block w-full max-w-6 rounded-t bg-olivo"
                    style={{ height: `${(s.piezas / maximo) * 100}%` }}
                  />
                )}
                <span
                  aria-hidden
                  className={`pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap border border-linea bg-white px-3 py-2 text-base group-hover:block group-focus:block ${i < serie.length / 2 ? "left-0" : "right-0"}`}
                >
                  <strong className="font-medium">{piezas(s.piezas)}</strong>, {pesos(s.importe)}
                  <span className="block text-gris">{nombrar(s.inicio)}</span>
                </span>
              </li>
            ))}
          </ol>
          <p aria-hidden className="flex justify-between pt-2 text-base text-gris">
            <span>{nombrar(serie[0].inicio)}</span>
            <span>{nombrar(serie[serie.length - 1].inicio)}</span>
          </p>
        </>
      )}
    </figure>
  );
}

function Existencias({ producto: p }: { producto: VentaProducto }) {
  if (p.existencias === null) return <span className="text-gris">Sin límite</span>;
  return (
    <>
      {p.existencias}
      {p.existencias <= POCAS && (
        <span className="etiqueta block text-[#9b2c1f]">{p.existencias === 0 ? "Agotado" : "Quedan pocas"}</span>
      )}
    </>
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
  const porReponer = v.productos.filter((p) => p.activo && p.existencias !== null && p.existencias <= POCAS).length;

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

      <dl className="grid grid-cols-2 gap-x-6 gap-y-8 pt-6 lg:grid-cols-4">
        <Cifra nombre="Vendido" valor={pesos(v.importe)} nota="Sin contar envíos" />
        <Cifra nombre="Piezas vendidas" valor={String(v.piezas)} />
        <Cifra nombre="Pedidos pagados" valor={String(v.totalPedidos)} />
        <Cifra nombre="Por reponer" valor={String(porReponer)} nota={`Productos con ${POCAS} piezas o menos`} />
      </dl>

      <Grafica serie={v.serie} periodo={periodo} />

      <section className="pt-14">
        <h2 className="text-3xl">Inventario por producto</h2>
        <p className="max-w-2xl pt-2 text-gris">
          Suma las piezas que te lleguen y resta las que vendas en persona. Las ventas en línea se descuentan solas.
        </p>
        <table className="mt-4 w-full text-left max-md:block">
          <thead className="max-md:sr-only">
            <tr className="etiqueta border-b border-tinta text-gris">
              <th scope="col" className="py-3 pr-4 font-medium">Producto</th>
              <th scope="col" className="py-3 pr-4 text-right font-medium">Vendidas</th>
              <th scope="col" className="py-3 pr-4 text-right font-medium">Importe</th>
              <th scope="col" className="py-3 pr-8 text-right font-medium">Disponibles</th>
              <th scope="col" className="py-3 font-medium">Ajustar piezas</th>
            </tr>
          </thead>
          <tbody className="max-md:block">
            {v.productos.map((p) => (
              <tr
                key={p.id}
                className="border-b border-linea align-top max-md:grid max-md:grid-cols-[auto_1fr_auto] max-md:gap-x-3 xs:max-md:gap-x-8 max-md:gap-y-3 max-md:py-5"
              >
                <th scope="row" className="py-4 pr-4 text-xl font-normal max-md:col-span-full max-md:p-0">
                  {conColor(p)}
                  {!p.activo && <span className="etiqueta ml-3 text-gris">Oculto</span>}
                </th>
                <td className="py-4 pr-4 text-right lining-nums tabular-nums max-md:p-0 max-md:text-left">
                  <span aria-hidden className="etiqueta block text-gris md:hidden">Vendidas</span>
                  {p.piezas}
                </td>
                <td className="py-4 pr-4 text-right lining-nums tabular-nums max-md:p-0 max-md:text-left">
                  <span aria-hidden className="etiqueta block text-gris md:hidden">Importe</span>
                  {pesos(p.importe)}
                </td>
                <td className="py-4 pr-8 text-right lining-nums tabular-nums max-md:p-0 max-md:text-left">
                  <span aria-hidden className="etiqueta block text-gris md:hidden">Disponibles</span>
                  <Existencias producto={p} />
                </td>
                <td className="py-2 max-md:col-span-full max-md:p-0">
                  <Ajuste key={String(p.existencias === null)} id={p.id} nombre={conColor(p)} sinLimite={p.existencias === null} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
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
      <h1 className="titular pb-8 pt-12 text-5xl">Ventas e inventario</h1>
      <Suspense>
        <Contenido searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
