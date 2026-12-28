import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after, connection } from "next/server";
import { Suspense } from "react";
import { enviarCorreosDePago } from "@/lib/aviso-venta";
import { colores } from "@/lib/catalogo";
import { hayCorreo } from "@/lib/correo";
import { db } from "@/lib/db";
import { sincronizarPedido, type EstadoPago } from "@/lib/pedidos";
import { precio, sitio } from "@/lib/sitio";
import { VaciarBolsa } from "./VaciarBolsa";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "Tu pedido", robots: { index: false }, referrer: "no-referrer" };

const mensajes: Record<EstadoPago, { titulo: string; texto: string }> = {
  pagado: { titulo: "Gracias por tu compra", texto: `Recibimos tu pago. Entrega estimada ${sitio.envio.plazo}.` },
  pendiente: {
    titulo: "Estamos esperando tu pago",
    texto: "Si elegiste pagar en efectivo o por transferencia, puede tardar en reflejarse. Esta página se actualiza al recargarla.",
  },
  fallido: { titulo: "El pago no se completó", texto: "No se hizo el cobro. Tus piezas siguen en la bolsa para intentarlo de nuevo." },
  cancelado: { titulo: "El pago se canceló", texto: "No se hizo el cobro. Tus piezas siguen en la bolsa para intentarlo de nuevo." },
  reembolsado: { titulo: "Tu pago fue reembolsado", texto: "Mercado Pago devolvió el importe de este pedido." },
};

type Pedido = { numero: string; estado: EstadoPago; envio: number; total: number; mp_order_id: string | null; ticket_enviado: Date | null; venta_avisada: Date | null };
type Linea = { id: string; nombre: string; color: string | null; talla: string | null; precio: number; cantidad: number };

const leer = async (id: string) =>
  (await db()<Pedido[]>`select numero, estado, envio, total, mp_order_id, ticket_enviado, venta_avisada from pedidos where id = ${id}`)[0];

async function Contenido({ params }: Props) {
  await connection();
  const { id } = await params;
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) notFound();

  let pedido = await leer(id);
  if (!pedido) notFound();
  if (pedido.estado === "pendiente" && pedido.mp_order_id) {
    // El cliente puede volver antes de que llegue el aviso de Mercado Pago.
    try {
      await sincronizarPedido(pedido.mp_order_id);
      pedido = await leer(id);
    } catch (e) {
      console.error("No se pudo consultar el pago", e);
    }
  }
  if (pedido.estado === "pagado" && (!pedido.ticket_enviado || !pedido.venta_avisada) && hayCorreo())
    after(() => enviarCorreosDePago(id).catch((e) => console.error("No se pudieron enviar los correos del pago", e)));
  const lineas = await db()<Linea[]>`
    select id, nombre, color, talla, precio, cantidad from pedido_lineas where pedido_id = ${id} order by id`;
  const { titulo, texto } = mensajes[pedido.estado];
  const reintentar = pedido.estado === "fallido" || pedido.estado === "cancelado";

  return (
    <>
      {pedido.estado === "pagado" && <VaciarBolsa />}
      <h1 className="titular text-5xl text-olivo">{titulo}</h1>
      <p className="mt-5 text-xl">{texto}</p>
      {pedido.estado === "pagado" && hayCorreo() && (
        <p className="mt-2 text-xl">Te mandamos el ticket de compra por correo. Si no lo ves, revisa el correo no deseado.</p>
      )}
      <div className="etiqueta mt-10 border-t border-linea">
        <p className="py-4 text-gris">Pedido {pedido.numero}</p>
        <ul>
          {lineas.map((l) => (
            <li key={l.id} className="flex justify-between gap-4 border-t border-linea py-4">
              <span>
                {l.nombre}
                <span className="block text-gris">
                  {[l.color && colores[l.color]?.nombre, l.talla && `Talla ${l.talla}`, l.cantidad > 1 && `${l.cantidad} piezas`]
                    .filter(Boolean)
                    .join(", ")}
                </span>
              </span>
              <span>{precio(l.precio * l.cantidad)}</span>
            </li>
          ))}
          <li className="flex justify-between border-t border-linea py-4">
            <span>Envío</span>
            <span>{pedido.envio ? precio(pedido.envio) : "Gratis"}</span>
          </li>
          <li className="flex justify-between border-t border-linea py-4 text-sm font-semibold">
            <span>Total</span>
            <span>{precio(pedido.total)}</span>
          </li>
        </ul>
      </div>
      <Link href={reintentar ? "/checkout" : "/coleccion/todo"} className="etiqueta boton mt-8">
        {reintentar ? "Volver a intentar" : "Seguir viendo la colección"}
      </Link>
    </>
  );
}

export default function PaginaPedido({ params }: Props) {
  return (
    <div className="mx-auto min-h-[60vh] max-w-2xl px-5 pt-12 lg:pt-20">
      <Suspense fallback={<p role="status">Consultando tu pago</p>}>
        <Contenido params={params} />
      </Suspense>
    </div>
  );
}
