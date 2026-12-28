"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Foto } from "@/components/Foto";
import { colores } from "@/lib/catalogo";
import { calcularEnvio, precio } from "@/lib/sitio";
import { useBolsa, vaciarBolsa } from "@/lib/tienda";
import { crearPedido } from "./acciones";
import { CAMPOS, ESTADOS, type Campo, type EstadoPedido } from "./campos";

function Entrada({ c, error, valor }: { c: Campo; error?: string; valor?: string }) {
  const comun = {
    id: c.id,
    name: c.id,
    defaultValue: valor ?? "",
    autoComplete: c.auto,
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? `${c.id}-error` : undefined,
    className: "campo",
  };
  return (
    <div className={c.ancho ? "sm:col-span-2" : ""}>
      <label htmlFor={c.id} className="etiqueta text-gris">
        {c.nombre}
        {c.opcional && " (opcional)"}
      </label>
      {c.id === "estado" ? (
        <select key={valor} {...comun}>
          <option value="">Elige</option>
          {ESTADOS.map((e) => (
            <option key={e}>{e}</option>
          ))}
        </select>
      ) : (
        <input {...comun} type={c.tipo ?? "text"} inputMode={c.modo} />
      )}
      {error && (
        <p id={`${c.id}-error`} className="pt-1 text-base text-[#9b2c1f]">
          {error}
        </p>
      )}
    </div>
  );
}

export function Formulario({ cobroActivo }: { cobroActivo: boolean }) {
  const { lineas, subtotal, faltan } = useBolsa();
  const [estado, enviar, enviando] = useActionState(
    async (previo: EstadoPedido, form: FormData) => {
      const respuesta = await crearPedido(previo, form);
      if (respuesta.tipo === "prueba") vaciarBolsa();
      if (respuesta.tipo === "pagar") window.location.assign(respuesta.url);
      return respuesta;
    },
    { tipo: "inicial" },
  );
  const envio = calcularEnvio(subtotal);

  if (estado.tipo === "prueba")
    return (
      <div
        role="status"
        className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-5 text-center"
      >
        <h1 className="titular text-5xl text-olivo">Pedido de prueba listo</h1>
        <p className="mt-5 text-xl">
          Total de {precio(estado.total)}. No se hizo ningún cobro y tus datos no se guardaron.
        </p>
        <Link href="/" className="etiqueta boton mt-8">
          Volver al inicio
        </Link>
      </div>
    );

  if (!lineas.length)
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 px-5 text-center">
        <h1 className="titular text-4xl">Tu bolsa está vacía</h1>
        <Link href="/coleccion/todo" className="etiqueta boton">
          Descubrir la colección
        </Link>
      </div>
    );

  return (
    <form
      action={enviar}
      noValidate
      className="mx-auto grid max-w-6xl gap-x-20 gap-y-12 px-5 pt-10 lg:grid-cols-[1fr_24rem] lg:pt-16"
    >
      <div>
        <h1 className="titular text-4xl lg:text-5xl">Finalizar compra</h1>
        {!cobroActivo && (
          <p className="mt-6 bg-arena/50 px-4 py-3">
            Tienda en modo de prueba: puedes recorrer la compra completa, pero no se cobra ni se guarda ningún dato.
          </p>
        )}
        <h2 className="mb-5 mt-10 text-2xl">Contacto y entrega</h2>
        <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
          {CAMPOS.map((c) => (
            <Entrada
              key={c.id}
              c={c}
              error={estado.tipo === "error" ? estado.errores[c.id] : undefined}
              valor={estado.tipo === "error" ? estado.valores[c.id] : undefined}
            />
          ))}
        </div>
        <h2 className="mb-3 mt-12 text-2xl">Pago</h2>
        <p className="border border-linea p-5 text-gris">
          {cobroActivo
            ? "Pagas en la página segura de Mercado Pago, con las formas de pago que ahí aparezcan. Después regresas a la tienda. Te apartamos las piezas 30 minutos."
            : "Aquí se abrirá Mercado Pago cuando se conecte la cuenta."}
        </p>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <h2 className="mb-2 text-2xl">Tu pedido</h2>
        <ul>
          {lineas.map((l) => (
            <li key={`${l.slug}-${l.talla}`} className="etiqueta flex gap-4 border-b border-linea py-4">
              <span className="relative aspect-[4/5] w-16 shrink-0 bg-lienzo">
                <Foto src={l.producto.imagen} alt="" sizes="64px" className="object-contain p-1" />
              </span>
              <span className="flex-1">
                {l.producto.nombre}
                <span className="block text-gris">
                  {[
                    l.producto.color && colores[l.producto.color]?.nombre,
                    l.talla && `Talla ${l.talla}`,
                    l.cantidad > 1 && `${l.cantidad} piezas`,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </span>
              </span>
              <span>{precio(l.producto.precio * l.cantidad)}</span>
            </li>
          ))}
        </ul>
        <dl className="etiqueta grid grid-cols-2 gap-y-2 py-5 [&_dd]:text-right">
          <dt>Subtotal</dt>
          <dd>{precio(subtotal)}</dd>
          <dt>Envío</dt>
          <dd>{envio ? precio(envio) : "Gratis"}</dd>
          <dt className="pt-3 text-sm font-semibold">Total</dt>
          <dd className="pt-3 text-sm font-semibold">{precio(subtotal + envio)}</dd>
        </dl>
        <input
          type="hidden"
          name="lineas"
          value={JSON.stringify(lineas.map(({ slug, talla, cantidad }) => ({ slug, talla, cantidad })))}
        />
        <input type="hidden" name="total" value={subtotal + envio} />
        <button type="submit" disabled={faltan || enviando || estado.tipo === "pagar"} className="etiqueta boton w-full">
          {enviando || estado.tipo === "pagar"
            ? "Abriendo el pago"
            : cobroActivo
              ? "Pagar con Mercado Pago"
              : "Hacer pedido de prueba"}
        </button>
        <p role="alert" className="pt-3 text-base text-[#9b2c1f]">
          {faltan
            ? "Ya no quedan suficientes piezas de algo en tu bolsa. Ajusta la cantidad en la bolsa para continuar."
            : estado.tipo === "error" && (estado.general ?? "Revisa los campos marcados.")}
        </p>
      </aside>
    </form>
  );
}
