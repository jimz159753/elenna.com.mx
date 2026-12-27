import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Foto } from "@/components/Foto";
import { Titulo } from "@/components/Movimiento";
import { RejillaColeccion } from "@/components/RejillaColeccion";
import { Tira } from "@/components/Tira";
import { colecciones, deColeccion, esColeccion, principales } from "@/lib/catalogo";
import { obtenerProductos } from "@/lib/productos";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = () => Object.keys(colecciones).map((slug) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!esColeccion(slug)) return {};
  const { titulo, descripcion } = colecciones[slug];
  return { title: titulo, description: descripcion, alternates: { canonical: `/coleccion/${slug}` } };
}

async function Contenido({ params }: Props) {
  const { slug } = await params;
  if (!esColeccion(slug)) notFound();
  const productos = deColeccion(await obtenerProductos(), slug);

  return (
    <>
      <Titulo as="h1" className="titular px-2 pb-4 pt-8 text-4xl lg:px-12 lg:text-5xl">
        {colecciones[slug].titulo}
      </Titulo>
      {productos.length > 0 && (
        <div className="pb-6">
          <Tira etiqueta="Modelos">
            {principales(productos).map((p) => (
              <li key={p.slug} className="w-[28%] shrink-0 snap-start sm:w-[18%] lg:w-auto lg:min-w-36 lg:flex-1">
                <Link href={`/producto/${p.slug}`} className="group block text-center">
                  <span className="relative mx-auto block aspect-[4/5] w-full max-w-36">
                    <Foto
                      src={p.imagen}
                      alt=""
                      sizes="9rem"
                      loading="eager"
                      className="object-contain transition-transform duration-500 group-hover:-translate-y-1"
                    />
                  </span>
                  {p.nombre}
                </Link>
              </li>
            ))}
          </Tira>
        </div>
      )}
      {productos.length ? (
        <RejillaColeccion slug={slug} productos={productos} />
      ) : (
        <p className="border-t border-linea py-28 text-center text-2xl">
          Muy pronto encontrarás aquí las primeras piezas.
        </p>
      )}
    </>
  );
}

/** Reserva el espacio de la cuadrícula mientras llega la colección, para que la navegación sea inmediata. */
function ContenidoVacio() {
  return (
    <div role="status" aria-label="Cargando colección" className="min-h-dvh pt-72">
      <div className="grid grid-cols-2 gap-x-2.5 gap-y-10 border-t border-linea pt-[3.1rem] lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="aspect-[4/5] bg-lienzo" />
        ))}
      </div>
    </div>
  );
}

export default function PaginaColeccion({ params }: Props) {
  return (
    <div className="px-3">
      <Suspense fallback={<ContenidoVacio />}>
        <Contenido params={params} />
      </Suspense>
    </div>
  );
}
