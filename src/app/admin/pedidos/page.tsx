import type { Metadata } from "next";
import Link from "next/link";
import { Fragment, Suspense } from "react";
import { normalizarContacto } from "@/lib/avisos";
import { conColor } from "@/lib/catalogo";
import { entregas, esEntrega, type Entrega } from "@/lib/entregas";
import { pesos } from "@/lib/sitio";
import { leerPedidos, MAX_PEDIDOS, type PedidoVendido } from "@/lib/ventas";
import { accesoCerrado, Navegacion, Nota } from "../Acceso";
import { Insignia, tonoEntrega, tonos } from "../Insignia";
import { CopiarDireccion, EstatusEntrega } from "./Pedido";

export const metadata: Metadata = { title: "Pedidos", robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ pruebas?: string | string[]; envio?: string | string[] }> };

const fechaHora = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Mexico_City" });

function Venta({ pedido: p }: { pedido: PedidoVendido }) {
  const cliente = `${p.nombre} ${p.apellidos}`;
  const direccion = [p.calle, p.interior, `${p.colonia}, C.P. ${p.cp}`, `${p.ciudad}, ${p.estado_mx}`].filter(Boolean);
  const whatsapp = normalizarContacto("whatsapp", p.telefono);
  const tono = p.estado === "pagado" ? tonoEntrega[p.entrega] : "rojo";
  return (
    // El color del estatus va solo en la orilla; el fondo y el texto siguen siendo los de la tarjeta.
    <li className={`border-l-[6px] ${tonos[tono].split(" ")[0]}`}>
      <div className="border border-l-0 border-linea bg-white px-4 pt-4 sm:px-5">
        <div className="grid gap-x-6 gap-y-3 md:grid-cols-[1fr_1.3fr_7rem_12rem]">
          <div>
            <h2 className="flex flex-wrap items-center gap-2 text-lg font-semibold leading-tight">
              Pedido {p.numero}
              {p.prueba && <Insignia tono="gris">Prueba</Insignia>}
              {p.sin_existencias && p.estado === "pagado" && <Insignia tono="rojo">Faltan piezas</Insignia>}
            </h2>
            <p className="pt-0.5 text-gris">{fechaHora.format(p.pagado)}</p>
            {p.sin_existencias && p.estado === "pagado" && (
              <p className="pt-1 text-[#8a2618]">Se pagó cuando ya no quedaban suficientes. Revisa si puedes surtirlo.</p>
            )}
          </div>
          <div className="min-w-0 break-words">
            {p.lineas.map((l, i) => (
              <p key={i} className="font-medium">
                {l.cantidad} × {conColor(l)}
                {l.talla && `, talla ${l.talla}`}
              </p>
            ))}
            <p className="text-gris">{cliente}</p>
          </div>
          <p className="text-lg font-semibold leading-tight tabular-nums md:text-right">
            {pesos(p.total)}
            <span className="block pt-0.5 text-sm font-normal text-gris">Con envío</span>
          </p>
          {p.estado === "pagado" ? (
            <EstatusEntrega id={p.id} numero={p.numero} entrega={p.entrega} />
          ) : (
            <p>
              <Insignia tono="rojo">Reembolsado</Insignia>
              <span className="block pt-1 font-medium text-[#8a2618]">No lo envíes</span>
            </p>
          )}
        </div>
        <details className="mt-1">
          <summary className="etiqueta enlace py-3.5">Datos del comprador</summary>
          <div className="grid gap-x-6 gap-y-6 border-t border-linea pb-5 pt-4 md:grid-cols-3">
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
              <dl className="grid grid-cols-[1fr_auto] gap-x-4 pt-1 tabular-nums">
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
                <dt className="mt-1 border-t border-linea pt-1 font-semibold">Total</dt>
                <dd className="mt-1 border-t border-linea pt-1 text-right font-semibold">{pesos(p.total)}</dd>
              </dl>
            </div>
          </div>
        </details>
      </div>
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
        <p className="pt-2 text-gris">
          {conPruebas ? `La lista incluye pedidos de prueba: ${pruebas}. ` : `Pedidos de prueba ocultos: ${pruebas}. `}
          <Link href={enlace(entrega, !conPruebas)} className="enlace inline-block py-2.5 text-tinta">
            {conPruebas ? "Quitarlos" : "Incluirlos"}
          </Link>
        </p>
      )}
      <nav aria-label="Estatus del envío" className="flex flex-wrap gap-2 pt-4">
        {([null, ...Object.keys(entregas)] as (Entrega | null)[]).map((e) => (
          <Link
            key={e ?? "todos"}
            href={enlace(e, conPruebas)}
            scroll={false}
            aria-current={e === entrega ? "true" : undefined}
            className={`etiqueta flex min-h-11 items-center gap-2 border px-3.5 transition-shadow hover:ring-1 hover:ring-tinta aria-[current]:ring-2 aria-[current]:ring-tinta ${e ? tonos[tonoEntrega[e]] : "border-linea bg-white"}`}
          >
            {e ? entregas[e].lista : "Todos"}
            {e && <strong className="text-sm font-bold tabular-nums">{cuentas[e] ?? 0}</strong>}
          </Link>
        ))}
      </nav>
      {pedidos.length === 0 ? (
        <p className="pt-3 text-gris">
          {entrega ? "No hay pedidos con este estatus." : "Aquí aparecerán los pedidos pagados."}
        </p>
      ) : (
        <ul className="mt-5 space-y-3">
          {pedidos.map((p) => (
            <Venta key={p.id} pedido={p} />
          ))}
        </ul>
      )}
      {pedidos.length === MAX_PEDIDOS && (
        <p className="pt-3 text-gris">Se muestran {MAX_PEDIDOS} pedidos como máximo.</p>
      )}
    </>
  );
}

export default function Pedidos({ searchParams }: Props) {
  return (
    <>
      <h1 className="titular pb-6 pt-10 text-5xl">Pedidos</h1>
      <Suspense>
        <Contenido searchParams={searchParams} />
      </Suspense>
    </>
  );
}
