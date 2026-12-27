import type { Metadata } from "next";
import Link from "next/link";
import { Fragment, Suspense } from "react";
import { normalizarContacto } from "@/lib/avisos";
import { conColor } from "@/lib/catalogo";
import { entregas, esEntrega, type Entrega } from "@/lib/entregas";
import { pesos } from "@/lib/sitio";
import { leerPedidos, MAX_PEDIDOS, type PedidoVendido } from "@/lib/ventas";
import { accesoCerrado, Navegacion, Nota } from "../Acceso";
import { CopiarDireccion, EstatusEntrega } from "./Pedido";

export const metadata: Metadata = { title: "Pedidos", robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ pruebas?: string | string[]; envio?: string | string[] }> };

const fechaHora = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Mexico_City" });
function Venta({ pedido: p }: { pedido: PedidoVendido }) {
  const cliente = `${p.nombre} ${p.apellidos}`;
  const direccion = [p.calle, p.interior, `${p.colonia}, C.P. ${p.cp}`, `${p.ciudad}, ${p.estado_mx}`].filter(Boolean);
  const whatsapp = normalizarContacto("whatsapp", p.telefono);
  return (
    <li className="border-b border-linea py-5">
      <div className="grid gap-x-6 gap-y-3 md:grid-cols-[1fr_1.2fr_7rem_12rem]">
        <div>
          <h2 className="text-xl">
            Pedido {p.numero}
            {p.prueba && <span className="etiqueta ml-3 text-gris">Prueba</span>}
          </h2>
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
            <h3 className="etiqueta text-gris">Contacto</h3>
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
            <h3 className="etiqueta text-gris">Dirección de envío</h3>
            <div className="pt-1">
              {direccion.map((d, i) => (
                <p key={i}>{d}</p>
              ))}
            </div>
            <CopiarDireccion texto={[cliente, ...direccion, `Tel. ${p.telefono}`].join("\n")} />
          </div>
          <div>
            <h3 className="etiqueta text-gris">Pago</h3>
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
  const conPruebas = params.pruebas === "si";
  const entrega = esEntrega(params.envio) ? params.envio : null;
  const enlace = (envio: Entrega | null, pruebas: boolean) => {
    const q = new URLSearchParams({ ...(envio && { envio }), ...(pruebas && { pruebas: "si" }) });
    return `/admin/pedidos${q.size ? `?${q}` : ""}`;
  };
  const { pedidos, cuentas, pruebas } = await leerPedidos(entrega, conPruebas);

  return (
    <>
      <Navegacion actual="/admin/pedidos" />
      <Nota>Cambia el estatus conforme avances con cada envío. Al cliente no se le avisa.</Nota>
      {pruebas > 0 && (
        <p className="pt-2 text-base text-gris">
          {conPruebas ? `La lista incluye pedidos de prueba: ${pruebas}. ` : `Pedidos de prueba ocultos: ${pruebas}. `}
          <Link href={enlace(entrega, !conPruebas)} className="enlace inline-block py-2.5 text-tinta">
            {conPruebas ? "Quitarlos" : "Incluirlos"}
          </Link>
        </p>
      )}
      <nav aria-label="Estatus del envío" className="flex flex-wrap gap-x-5 pt-2 sm:gap-x-6">
        {([null, ...Object.keys(entregas)] as (Entrega | null)[]).map((e) => (
          <Link
            key={e ?? "todos"}
            href={enlace(e, conPruebas)}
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
    </>
  );
}

export default function Pedidos({ searchParams }: Props) {
  return (
    <div className="mx-auto min-h-[60vh] max-w-5xl px-5 pb-14 lining-nums">
      <h1 className="titular pb-8 pt-12 text-5xl">Pedidos</h1>
      <Suspense>
        <Contenido searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
