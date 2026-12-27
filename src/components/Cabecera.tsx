"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { principales, tiposCon, type Coleccion } from "@/lib/catalogo";
import { CON_MOVIMIENTO, gsap, useGSAP } from "@/lib/gsap";
import { abrirBolsa, useFavoritos, usePiezas } from "@/lib/tienda";
import { Buscador } from "./Buscador";
import { useCatalogo } from "./CatalogoProvider";
import { Bolsa, Cerrar, Corazon, Lupa, Menu } from "./Iconos";
import { Panel } from "./Panel";

const menus: { id: Coleccion; nombre: string; fotos: { src: string; alt: string }[] }[] = [
  {
    id: "bolsas",
    nombre: "Bolsas",
    fotos: [
      { src: "/img/pdp/nido-camel.webp", alt: "Bolsa Nido camel" },
      { src: "/img/editorial/mosaico-1.webp", alt: "Bolsa Luna camel" },
      { src: "/img/editorial/duo-1.webp", alt: "Bolsa Brisa arena" },
    ],
  },
  {
    id: "ropa",
    nombre: "Ropa de lino",
    fotos: [
      { src: "/img/editorial/duo-2.webp", alt: "Vestido Marea terracota" },
      { src: "/img/editorial/mosaico-2.webp", alt: "Blusa Salvia olivo" },
      { src: "/img/pdp/camisa-crudo.webp", alt: "Camisa Bruma cruda" },
    ],
  },
];

type PropsEnlaces = { coleccion: Coleccion; alElegir: () => void };

function EnlacesSubmenu({ coleccion, alElegir }: PropsEnlaces) {
  const productos = useCatalogo();
  const tipos = tiposCon(productos, coleccion);
  const modelos = principales(productos.filter((p) => p.coleccion === coleccion)).slice(0, 8);
  return (
    <div className="flex gap-12">
      <ul className="space-y-1.5">
        {tipos.length > 0 && <li className="pb-2 text-gris">Categorías</li>}
        {tipos.map((t) => (
          <li key={t.id}>
            <Link href={`/coleccion/${coleccion}?tipo=${t.id}`} onClick={alElegir} className="hover:underline">
              {t.nombre}
            </Link>
          </li>
        ))}
        <li className={tipos.length > 0 ? "pt-3" : ""}>
          <Link href={`/coleccion/${coleccion}`} onClick={alElegir} className="etiqueta enlace">
            Ver todo
          </Link>
        </li>
      </ul>
      {modelos.length > 0 && (
        <ul className="space-y-1.5">
          <li className="pb-2 text-gris">Modelos</li>
          {modelos.map((p) => (
            <li key={p.slug}>
              <Link href={`/producto/${p.slug}`} onClick={alElegir} className="hover:underline">
                {p.nombre}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function TiposMovil({ coleccion, alElegir }: PropsEnlaces) {
  return tiposCon(useCatalogo(), coleccion).map((t) => (
    <li key={t.id}>
      <Link href={`/coleccion/${coleccion}?tipo=${t.id}`} onClick={alElegir} className="block py-1.5">
        {t.nombre}
      </Link>
    </li>
  ));
}

export function Cabecera() {
  const ruta = usePathname();
  const [arriba, setArriba] = useState(true);
  const [submenu, setSubmenu] = useState<Coleccion | null>(null);
  const [movil, setMovil] = useState(false);
  const [buscar, setBuscar] = useState(false);
  const piezas = usePiezas();
  const favoritos = useFavoritos();

  useEffect(() => {
    const medir = () => setArriba(window.scrollY < 24);
    medir();
    window.addEventListener("scroll", medir, { passive: true });
    return () => window.removeEventListener("scroll", medir);
  }, []);

  const desplegado = useRef<HTMLDivElement>(null);
  const estabaAbierto = useRef(false);
  useGSAP(
    () => {
      const el = desplegado.current;
      const yaAbierto = estabaAbierto.current;
      estabaAbierto.current = Boolean(el);
      if (!el) return;
      gsap.matchMedia().add(CON_MOVIMIENTO, () => {
        // Al pasar de un menú a otro solo cambia el contenido; el fondo no se vuelve a desplegar.
        if (!yaAbierto) {
          gsap.from(el, { clipPath: "inset(0% 0% 100% 0%)", duration: 0.6, clearProps: "clipPath" });
        }
        gsap.from(el.children, { y: 18, opacity: 0, duration: 0.7, stagger: 0.06, clearProps: "transform,opacity" });
      });
    },
    { dependencies: [submenu], revertOnUpdate: true },
  );

  const portada = ruta === "/";
  const claro = portada && arriba && !submenu;
  const activo = menus.find((m) => m.id === submenu);
  const cerrar = () => setSubmenu(null);

  return (
    <>
      <header
        onMouseLeave={cerrar}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && cerrar()}
        onKeyDown={(e) => e.key === "Escape" && cerrar()}
        className={`${portada ? "fixed" : "sticky"} inset-x-0 top-0 z-40 transition-colors duration-300 ${
          claro ? "text-white" : submenu ? "bg-white" : "border-b border-linea bg-white/90 backdrop-blur-md"
        }`}
      >
        <div className="grid h-14 grid-cols-[1fr_auto_1fr] items-center px-3 lg:h-16">
          <div className="flex items-center">
            <button type="button" aria-label="Abrir menú" onClick={() => setMovil(true)} className="-ml-1 p-2 lg:hidden">
              <Menu />
            </button>
            <button type="button" aria-label="Buscar" onClick={() => setBuscar(true)} className="p-2 lg:hidden">
              <Lupa />
            </button>
            <nav aria-label="Principal" className="etiqueta hidden h-16 items-center gap-5 whitespace-nowrap lg:flex xl:gap-8">
              {menus.map((m) => (
                <Link
                  key={m.id}
                  href={`/coleccion/${m.id}`}
                  onMouseEnter={() => setSubmenu(m.id)}
                  onFocus={(e) => e.currentTarget.matches(":focus-visible") && setSubmenu(m.id)}
                  onClick={cerrar}
                  className="flex h-full items-center"
                >
                  <span className={submenu === m.id ? "underline underline-offset-8" : ""}>{m.nombre}</span>
                </Link>
              ))}
              <Link href="/coleccion/todo" onMouseEnter={cerrar} className="flex h-full items-center">
                Ver todo
              </Link>
            </nav>
          </div>

          <Link href="/" aria-label="ELENNA, inicio" onClick={cerrar} className="block p-2">
            <span className="logo block w-28 lg:w-36 xl:w-40" />
          </Link>

          <div className="etiqueta flex items-center justify-end gap-1 whitespace-nowrap lg:gap-5 xl:gap-8">
            <Link href="/nuestra-historia" className="hidden lg:block">
              Nuestra historia
            </Link>
            <Link href="/ayuda" className="hidden lg:block">
              Ayuda
            </Link>
            <button type="button" onClick={() => setBuscar(true)} className="etiqueta hidden lg:block">
              Buscar
            </button>
            <div className="flex">
              <Link
                href="/favoritos"
                aria-label={`Favoritos: ${favoritos.length}`}
                className="flex items-center gap-1 p-2"
              >
                <Corazon className="size-5 lg:size-4" />
                <span className="hidden lg:inline">{favoritos.length}</span>
              </Link>
              <button
                type="button"
                aria-label={`Abrir bolsa de compra: ${piezas} ${piezas === 1 ? "pieza" : "piezas"}`}
                onClick={abrirBolsa}
                className="etiqueta flex items-center gap-1 p-2"
              >
                <Bolsa className="size-5 lg:size-4" />
                <span>{piezas}</span>
              </button>
            </div>
          </div>
        </div>

        {activo && (
          <div ref={desplegado} className="absolute inset-x-0 top-full hidden grid-cols-4 gap-2.5 border-b border-linea bg-white px-3 pb-8 pt-4 lg:grid">
            <Suspense fallback={<div />}>
              <EnlacesSubmenu coleccion={activo.id} alElegir={cerrar} />
            </Suspense>
            {activo.fotos.map((f) => (
              <Link key={f.src} href={`/coleccion/${activo.id}`} onClick={cerrar} className="relative aspect-[16/11] overflow-hidden">
                <Image src={f.src} alt={f.alt} fill sizes="25vw" className="object-cover object-[50%_62%]" />
              </Link>
            ))}
          </div>
        )}
      </header>

      <Panel abierto={movil} alCerrar={() => setMovil(false)} lado="izquierda" etiqueta="Menú">
        <div className="flex min-h-full flex-col px-5 pb-8">
          <div className="flex h-14 items-center justify-between">
            <span className="logo w-28" />
            <button type="button" aria-label="Cerrar menú" onClick={() => setMovil(false)} className="-mr-2 p-2">
              <Cerrar />
            </button>
          </div>
          <nav aria-label="Menú móvil" className="mt-6">
            {menus.map((m) => (
              <details data-entra key={m.id} name="menu-movil" className="group border-b border-linea">
                <summary className="flex list-none items-center justify-between py-4 text-3xl">
                  {m.nombre}
                  <span aria-hidden className="text-2xl transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <ul className="pb-5 text-xl">
                  <li>
                    <Link href={`/coleccion/${m.id}`} onClick={() => setMovil(false)} className="block py-1.5">
                      Ver todo
                    </Link>
                  </li>
                  <Suspense>
                    <TiposMovil coleccion={m.id} alElegir={() => setMovil(false)} />
                  </Suspense>
                </ul>
              </details>
            ))}
            <Link
              data-entra
              href="/coleccion/todo"
              onClick={() => setMovil(false)}
              className="block border-b border-linea py-4 text-3xl"
            >
              Toda la colección
            </Link>
          </nav>
          <ul className="etiqueta mt-auto space-y-1 pt-10">
            {[
              ["/nuestra-historia", "Nuestra historia"],
              ["/ayuda", "Ayuda"],
              ["/favoritos", `Favoritos (${favoritos.length})`],
            ].map(([href, nombre]) => (
              <li data-entra key={href}>
                <Link href={href} onClick={() => setMovil(false)} className="block py-2">
                  {nombre}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Panel>

      <Buscador abierto={buscar} alCerrar={() => setBuscar(false)} />
    </>
  );
}
