"use client";

import Image from "next/image";
import Link from "next/link";
import { nombreCompleto, type Producto } from "@/lib/catalogo";
import { precio } from "@/lib/sitio";
import { agregar } from "@/lib/tienda";
import { BotonFavorito } from "./BotonFavorito";
import { Foto } from "./Foto";

export function Tarjeta({
  producto: p,
  sizes = "(min-width: 64rem) 25vw, 50vw",
  compraRapida = false,
  eager = false,
}: {
  producto: Producto;
  sizes?: string;
  compraRapida?: boolean;
  eager?: boolean;
}) {
  const nombre = nombreCompleto(p);
  const claseRapida =
    "etiqueta absolute inset-x-2 bottom-2 z-10 hidden bg-white py-3 text-center text-tinta transition hover:bg-tinta hover:text-white opacity-0 focus-visible:opacity-100 group-hover:opacity-100 lg:block";
  return (
    <article className="group relative">
      <div className="relative aspect-[4/5] overflow-hidden bg-lienzo">
        <Foto
          src={p.imagen}
          alt={nombre}
          sizes={sizes}
          loading={eager ? "eager" : "lazy"}
          className="object-contain p-[4%] transition-transform duration-700 ease-out motion-safe:group-hover:scale-[1.035]"
        />
        {p.escena && (
          <Image
            src={p.escena}
            alt=""
            fill
            sizes={sizes}
            className="hidden object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100 lg:block"
          />
        )}
        {compraRapida &&
          !p.agotado &&
          (p.tallas ? (
            <Link href={`/producto/${p.slug}`} className={claseRapida}>
              Elegir talla
            </Link>
          ) : (
            <button type="button" onClick={() => agregar(p, null)} className={claseRapida}>
              Agregar a la bolsa
            </button>
          ))}
      </div>
      <BotonFavorito
        slug={p.slug}
        nombre={nombre}
        className="absolute right-0 top-0 z-10 size-11 text-tinta transition-opacity focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:aria-pressed:opacity-100"
      />
      <div className="etiqueta pt-2.5">
        <h3>
          <Link href={`/producto/${p.slug}`} className="after:absolute after:inset-0">
            {p.nombre}
          </Link>
        </h3>
        <p className="opacity-70">{p.edicion}</p>
        <p className="mt-1.5 font-semibold">{p.agotado ? "Agotado, pide aviso" : precio(p.precio)}</p>
      </div>
    </article>
  );
}
