import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Desfile } from "@/components/Desfile";
import { Aparece, EscenaPortada, Flota, Paralaje, Titulo } from "@/components/Movimiento";
import { Tarjeta } from "@/components/Tarjeta";
import { principales } from "@/lib/catalogo";
import { obtenerProductos } from "@/lib/productos";
import { sitio } from "@/lib/sitio";

const VERTICAL = "(max-aspect-ratio: 1/1)";
const CON_MOVIMIENTO = "(prefers-reduced-motion: no-preference)";

function Portada() {
  // La foto es el primer cuadro del video: se ve al instante y el video sigue desde ahí.
  const comun = { alt: "Manos de un artesano enrollando una piel color camel sobre una mesa de madera", quality: 85 };
  const movil = getImageProps({ ...comun, src: "/img/editorial/portada-video-movil.webp", width: 1080, height: 1920, sizes: "100vw" });
  const { props } = getImageProps({
    ...comun,
    src: "/img/editorial/portada-video.webp",
    width: 1920,
    height: 1080,
    sizes: "100vw",
    loading: "eager",
    fetchPriority: "high",
  });
  return (
    <EscenaPortada className="relative h-svh min-h-[34rem] overflow-hidden bg-[#a5704f] text-white">
      <div data-foto className="absolute inset-0">
        <picture>
          <source media={VERTICAL} srcSet={movil.props.srcSet} sizes="100vw" />
          {/* eslint-disable-next-line jsx-a11y/alt-text -- alt viene en props */}
          <img {...props} className="absolute inset-0 size-full object-cover" />
        </picture>
        {/* Quien pide menos movimiento no descarga ningún video: se queda con la foto. */}
        <video autoPlay muted loop playsInline aria-hidden className="absolute inset-0 size-full object-cover">
          <source media={`${CON_MOVIMIENTO} and ${VERTICAL}`} src="/video/portada-celular.mp4" type="video/mp4" />
          <source media={CON_MOVIMIENTO} src="/video/portada-escritorio.mp4" type="video/mp4" />
        </video>
      </div>
      <div className="absolute inset-0 bg-linear-to-t from-black/50 via-black/10 to-black/40" />
      <div data-texto className="absolute bottom-10 left-5 right-5 lg:bottom-14 lg:left-11">
        <h1 data-titulo className="titular text-[clamp(2.4rem,4.2vw,4.2rem)] uppercase">Piel y lino</h1>
        <p data-linea className="mt-2 text-xl lg:text-2xl">
          Hecho a mano, hecho para durar.
        </p>
        <div data-linea className="mt-8">
          <Link href="/coleccion/todo" className="etiqueta enlace inline-block py-2">
            Descubrir la colección
          </Link>
        </div>
      </div>
    </EscenaPortada>
  );
}

function Editorial({
  src,
  alt,
  titulo,
  texto,
  href,
  posicion,
}: {
  src: string;
  alt: string;
  titulo: string;
  texto: string;
  href: string;
  posicion: string;
}) {
  return (
    <section className="relative aspect-[3/4] overflow-hidden text-white sm:aspect-[16/9] lg:max-h-[96vh] lg:w-full">
      <Paralaje>
        <Image src={src} alt={alt} fill sizes="(min-width: 40rem) 100vw, 240vw" className={`object-cover ${posicion}`} />
      </Paralaje>
      <div className="absolute inset-0 bg-linear-to-t from-black/55 to-transparent to-55%" />
      <div className="absolute bottom-6 left-5 lg:bottom-10 lg:left-9">
        <Titulo className="titular text-5xl lg:text-6xl">{titulo}</Titulo>
        <Aparece retraso={0.2}>
          <p className="mt-1 text-xl">{texto}</p>
          <Link href={href} className="etiqueta enlace mt-5 inline-block py-2">
            Descubrir
          </Link>
        </Aparece>
      </div>
    </section>
  );
}

const mosaico = [
  { src: "/img/editorial/corona-flores.webp", alt: "Blusón de lino beige con cinturón de piel y falda blanca, con corona de flores", posicion: "" },
  { src: "/img/editorial/bolsa-chocolate.webp", alt: "Bolsa de piel color chocolate junto a una planta", posicion: "object-[50%_74%]" },
  { src: "/img/editorial/sombrero-negro.webp", alt: "Conjunto de lino negro con sombrero y bolsa de flecos, en el bosque", posicion: "" },
  { src: "/img/editorial/lino-dos.webp", alt: "Dos conjuntos de lino, beige y olivo, entre los árboles", posicion: "" },
];

const collage = [
  { src: "/img/pdp/kimono-terracota.webp", clase: "left-0 top-[8%] w-[34%] lg:w-[17%]", r: 3 },
  { src: "/img/textura/piel-camel.webp", clase: "left-[40%] top-0 w-[24%] lg:left-[24%] lg:top-[30%] lg:w-[11%]", r: 8 },
  { src: "/img/pdp/duna-olivo.webp", clase: "right-0 top-[14%] w-[30%] lg:right-[24%] lg:top-[4%] lg:w-[14%]", r: 5.5 },
  { src: "/img/pdp/brisa-arena.webp", clase: "bottom-0 left-[12%] w-[30%] lg:left-[38%] lg:w-[15%]", r: 1.5 },
  { src: "/img/pdp/vestido-crudo.webp", clase: "bottom-[4%] right-[6%] w-[36%] lg:right-0 lg:bottom-auto lg:top-[22%] lg:w-[18%]", r: 6.5 },
];

async function DesfilePortada() {
  const productos = principales(await obtenerProductos());
  if (!productos.length) return null;
  // Con pocos productos se repite la lista para que la fila siempre llene la pantalla.
  return <Desfile productos={productos} repeticiones={Math.ceil(12 / productos.length)} />;
}

async function Seleccion() {
  const productos = principales(await obtenerProductos());
  return productos.slice(0, 6).map((p, i) => (
    <Aparece as="li" key={p.slug} retraso={i * 0.09} className="w-[62%] shrink-0 snap-center sm:w-[36%] lg:w-auto">
      <Tarjeta producto={p} compraRapida sizes="(min-width: 64rem) 16vw, 62vw" />
    </Aparece>
  ));
}

export default function Inicio() {
  return (
    <>
      <Portada />

      <section className="pt-20 text-center lg:pt-24">
        <ul className="titular text-[clamp(2.6rem,7.2vw,7.5rem)] uppercase text-olivo">
          {[
            ["/coleccion/bolsas", "Bolsas de piel"],
            ["/coleccion/ropa", "Ropa de lino"],
            ["/coleccion/todo", "Todo ELENNA"],
          ].map(([href, nombre], i) => (
            <li key={href}>
              <Link href={href} className="transition-opacity hover:opacity-50">
                <Titulo as="span" retraso={i * 0.08}>
                  {nombre}
                </Titulo>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-10 lg:mt-14">
          <Suspense fallback={<div className="h-57 lg:h-72" />}>
            <DesfilePortada />
          </Suspense>
        </div>
      </section>

      <Editorial
        src="/img/editorial/editorial-lino.webp"
        alt="Kimono, vestido, camisa y falda de lino colgados en un perchero de madera"
        titulo="El lino"
        texto="Prendas amplias, frescas y sin prisa"
        href="/coleccion/ropa"
        posicion="object-[84%_50%]"
      />

      <section aria-label="Selección" className="mt-6 bg-olivo px-3 py-10 text-arena lg:px-20 lg:py-12">
        <ul data-grupo className="sin-barra -mx-3 flex snap-x gap-2.5 overflow-x-auto px-3 lg:mx-0 lg:grid lg:grid-cols-6 lg:gap-6 lg:overflow-visible lg:px-0">
          <Suspense fallback={<li className="aspect-[4/7] w-[62%] shrink-0 sm:w-[36%] lg:w-auto" />}>
            <Seleccion />
          </Suspense>
        </ul>
      </section>

      <div className="mt-6">
        <Editorial
          src="/img/editorial/editorial-piel.webp"
          alt="Bolsas Alma camel y Duna vino sobre pedestales verde olivo"
          titulo="La piel"
          texto="Bolsas que mejoran con los años"
          href="/coleccion/bolsas"
          posicion="object-[76%_50%]"
        />
      </div>

      <ul className="grid grid-cols-2 gap-2.5 px-3 py-12 lg:grid-cols-4 lg:py-16">
        {mosaico.map((m, i) => (
          <Aparece as="li" efecto="cortina" key={m.src} retraso={i * 0.1} className="relative aspect-[3/4] overflow-hidden bg-lienzo">
            <Image src={m.src} alt={m.alt} fill sizes="(min-width: 64rem) 25vw, 50vw" className={`object-cover ${m.posicion}`} />
          </Aparece>
        ))}
      </ul>

      <section className="px-5 pb-12 text-center text-olivo">
        <Titulo className="text-2xl lg:text-3xl">Dos materiales nobles, una misma manera de hacer</Titulo>
        <Aparece retraso={0.3}>
          <Link href="/nuestra-historia" className="etiqueta enlace mt-4 inline-block py-2">
            Conoce nuestra historia
          </Link>
        </Aparece>
      </section>

      <div className="grid sm:grid-cols-2">
        {[
          ["/img/editorial/lino-pantalon.webp", "Conjunto de lino beige con pantalón amplio de holanes, en el bosque"],
          ["/img/editorial/cinturones-piel.webp", "Detalle de dos conjuntos, negro y crudo, con cinturones de piel"],
        ].map(([src, alt], i) => (
          <Aparece efecto="cortina" key={src} retraso={i * 0.12} className="relative aspect-[4/5] overflow-hidden bg-lienzo">
            <Image src={src} alt={alt} fill sizes="(min-width: 40rem) 50vw, 100vw" className="object-cover" />
          </Aparece>
        ))}
      </div>

      <section className="relative mt-20 h-[150vw] max-h-[56rem] overflow-hidden lg:h-[52vw]">
        {collage.map((c) => (
          <Flota key={c.src} recorrido={c.r} className={`absolute aspect-[4/5] ${c.clase}`}>
            <Image src={c.src} alt="" fill sizes="(min-width: 64rem) 18vw, 36vw" className="object-cover" />
          </Flota>
        ))}
        <a
          href={sitio.instagram}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute inset-x-0 top-[47%] z-10 mx-auto w-max bg-white/85 px-5 py-3 text-center text-2xl backdrop-blur-sm lg:left-[40%] lg:right-auto lg:top-[42%] lg:mx-0 lg:bg-transparent lg:backdrop-blur-none"
        >
          Síguenos en Instagram
          <span className="etiqueta mt-1 block underline underline-offset-4">{sitio.instagramUsuario}</span>
        </a>
      </section>
    </>
  );
}
