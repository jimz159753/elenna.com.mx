import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Compra } from "@/components/Compra";
import { Foto } from "@/components/Foto";
import { Aparece, Titulo } from "@/components/Movimiento";
import { Tarjeta } from "@/components/Tarjeta";
import { nombreCompleto, principales, type Producto } from "@/lib/catalogo";
import { obtenerProductos } from "@/lib/productos";
import { precio, sitio } from "@/lib/sitio";

const ESCRITORIO = "(min-width: 64rem)";

type Props = { params: Promise<{ slug: string }> };

const buscarProducto = async (slug: string) => (await obtenerProductos()).find((p) => p.slug === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await buscarProducto((await params).slug);
  if (!p) return {};
  return {
    title: nombreCompleto(p),
    description: p.descripcion || `${p.nombre}, de ELENNA.`,
    alternates: { canonical: `/producto/${p.slug}` },
    openGraph: p.escena ? { images: [p.escena] } : undefined,
  };
}

function Galeria({ p }: { p: Producto }) {
  const marco = "relative aspect-[4/5] w-[88%] shrink-0 snap-start overflow-hidden lg:w-full";
  const sizes = "(min-width: 64rem) 50vw, 88vw";
  const nombre = nombreCompleto(p);
  return (
    <div
      className="sin-barra flex snap-x snap-mandatory overflow-x-auto lg:block"
      tabIndex={0}
      role="group"
      aria-label="Fotos del producto"
    >
      <div className={`${marco} bg-lienzo lg:hidden`}>
        <Aparece efecto="fundido" className="absolute inset-0">
          <Foto
            src={p.imagen}
            alt={nombre}
            sizes="(min-width: 64rem) 1px, 88vw"
            loading="eager"
            className="object-contain p-6"
          />
        </Aparece>
      </div>
      {!p.escena && (
        <div className="relative hidden aspect-[4/5] bg-lienzo lg:block">
          {p.imagen && (
            <Aparece efecto="fundido" className="absolute inset-0">
              <Image src={p.imagen} alt={nombre} fill sizes="50vw" className="object-contain p-[8%]" />
            </Aparece>
          )}
        </div>
      )}
      {p.escena && (
        <div className={marco}>
          <Image
            src={p.escena}
            alt={`${nombre}, foto de ambiente`}
            fill
            sizes={sizes}
            loading="eager"
            className="object-cover"
          />
        </div>
      )}
      {/* El acercamiento acompaña a la foto de ambiente; sin ella, la pieza ya se ve completa arriba. */}
      {p.escena && p.imagen && (
        <div className={`${marco} bg-lienzo`}>
          <Image
            src={p.imagen}
            alt={`${nombre}, detalle`}
            fill
            sizes={sizes}
            className="origin-[50%_62%] scale-[1.7] object-contain"
          />
        </div>
      )}
      {p.fotos.length > 0 && (
        <div className="contents bg-lienzo lg:grid lg:grid-cols-2">
          {p.fotos.map((foto, i) => (
            <Aparece efecto="cortina" medios={ESCRITORIO} key={foto} retraso={(i % 2) * 0.12} className={`${marco} bg-lienzo`}>
              <Image
                src={foto}
                alt={`${nombre}, foto ${i + 2}`}
                fill
                sizes="(min-width: 64rem) 25vw, 88vw"
                className="object-contain p-6"
              />
            </Aparece>
          ))}
        </div>
      )}
      {p.textura && (
        <Aparece efecto="cortina" medios={ESCRITORIO} className={marco}>
          <Image
            src={p.textura}
            alt={`Textura ${p.coleccion === "bolsas" ? "de la piel" : "del lino"}`}
            fill
            sizes={sizes}
            className="object-cover"
          />
        </Aparece>
      )}
    </div>
  );
}

function Desplegable({ titulo, abierto, children }: { titulo: string; abierto?: boolean; children: React.ReactNode }) {
  return (
    <details open={abierto} className="group border-b border-linea">
      <summary className="flex list-none items-center justify-between py-4">
        {titulo}
        <span aria-hidden className="text-xl transition-transform group-open:rotate-45">
          +
        </span>
      </summary>
      <div className="pb-5 text-gris">{children}</div>
    </details>
  );
}

async function Ficha({ params }: Props) {
  const { slug } = await params;
  const productos = await obtenerProductos();
  const p = productos.find((x) => x.slug === slug);
  if (!p) notFound();
  const variantes = productos.filter((v) => v.modelo === p.modelo);

  const relacionados = principales(productos)
    .filter((r) => r.modelo !== p.modelo)
    .sort((a, b) => Number(b.coleccion === p.coleccion) - Number(a.coleccion === p.coleccion))
    .slice(0, 4);

  return (
    <>
      <div className="lg:grid lg:grid-cols-2">
        <Galeria p={p} />

        <div className="px-4 pt-6 lg:px-[6.5%] lg:pt-0">
          <div className="lg:sticky lg:top-16 lg:flex lg:min-h-[calc(100dvh-4rem)] lg:flex-col lg:pb-5 lg:pt-6">
            <nav aria-label="Ruta" className="etiqueta mb-3 text-center text-gris">
              <Link href={`/coleccion/${p.coleccion}`} className="hover:underline">
                {p.coleccion === "bolsas" ? "Bolsas de piel" : "Ropa de lino"}
              </Link>
            </nav>
            <div className="text-center">
              <h1 className="titular text-3xl">{p.nombre}</h1>
              <p className="etiqueta mt-1 text-gris">{p.edicion}</p>
              <p className="etiqueta mt-2 font-semibold">{precio(p.precio)}</p>
            </div>

            <div className="relative my-2 hidden min-h-64 flex-1 lg:block">
              <Aparece efecto="fundido" className="absolute inset-0">
                <Foto src={p.imagen} alt={nombreCompleto(p)} sizes="40vw" loading="eager" className="object-contain" />
              </Aparece>
            </div>

            <div className="my-5 lg:mb-4 lg:mt-0">
              {variantes.length > 1 && (
                <ul aria-label="Variantes" className="flex flex-wrap justify-center">
                  {variantes.map((v) => (
                    <li key={v.slug}>
                      <Link
                        href={`/producto/${v.slug}`}
                        scroll={false}
                        aria-label={nombreCompleto(v)}
                        aria-current={v.slug === p.slug ? "page" : undefined}
                        className="relative block h-20 w-18 border border-transparent hover:border-linea aria-[current=page]:border-tinta"
                      >
                        <Foto src={v.imagen} alt="" sizes="72px" loading="eager" className="object-contain p-1" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <Compra key={p.modelo} producto={p} />
            <p className="mt-3">Entrega estimada {sitio.envio.plazo}</p>
          </div>
        </div>
      </div>

      <section className="grid gap-x-16 gap-y-8 px-4 pt-14 lg:grid-cols-2 lg:px-20 lg:pt-24">
        <Aparece className="text-2xl leading-snug lg:text-[2rem]">{p.descripcion}</Aparece>
        <Aparece retraso={0.12} className="border-t border-linea">
          {p.detalles.length > 0 && (
            <Desplegable titulo="Detalles" abierto>
              <ul className="list-inside list-disc">
                {p.detalles.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </Desplegable>
          )}
          <Desplegable titulo="Material y cuidado">
            {p.coleccion === "bolsas"
              ? "Piel. Límpiala con un paño suave y seco, evita la humedad y guárdala lejos del sol directo."
              : "Lino. Lava en frío con colores similares, seca a la sombra y plancha todavía húmedo si lo prefieres liso."}
          </Desplegable>
          <Desplegable titulo="Envíos y cambios">
            Envío a todo México {sitio.envio.plazo}, gratis desde {precio(sitio.envio.gratisDesde)}. Tienes{" "}
            {sitio.diasParaCambios} días para solicitar un cambio.{" "}
            <Link href="/ayuda" className="enlace">
              Más información
            </Link>
          </Desplegable>
        </Aparece>
      </section>

      <section className="px-3 pt-20 lg:pt-28">
        <Titulo className="titular mb-6 px-1 text-3xl lg:text-4xl">También te puede gustar</Titulo>
        <ul className="grid grid-cols-2 gap-x-2.5 gap-y-10 lg:grid-cols-4">
          {relacionados.map((r, i) => (
            <Aparece as="li" key={r.slug} retraso={i * 0.09}>
              <Tarjeta producto={r} />
            </Aparece>
          ))}
        </ul>
      </section>
    </>
  );
}

/** Reserva el espacio de la ficha mientras llega el producto, para que la navegación sea inmediata. */
function FichaVacia() {
  return (
    <div role="status" aria-label="Cargando producto" className="min-h-dvh lg:grid lg:grid-cols-2">
      <div className="aspect-[4/5] bg-lienzo" />
      <div className="hidden px-[6.5%] pb-5 lg:flex lg:h-[calc(100dvh-4rem)] lg:flex-col lg:justify-end">
        <div className="h-[2.875rem] bg-lienzo" />
      </div>
    </div>
  );
}

export default function PaginaProducto({ params }: Props) {
  return (
    <Suspense fallback={<FichaVacia />}>
      <Ficha params={params} />
    </Suspense>
  );
}
