import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Aparece, Lectura, Paralaje, Titulo } from "@/components/Movimiento";

export const metadata: Metadata = { title: "Nuestra historia", description: "Piel y lino: los dos materiales de ELENNA." };

// Texto PROVISIONAL: sustitúyelo por la historia real de la marca.
const capitulos = [
  {
    titulo: "La piel",
    texto:
      "Nos gusta porque no se queda quieta: toma la forma de quien la lleva, se aclara, se oscurece y guarda memoria. Por eso dejamos las costuras a la vista y las siluetas simples.",
    src: "/img/textura/piel-camel.webp",
    alt: "Acercamiento a una costura sobre piel camel",
    href: "/coleccion/bolsas",
    enlace: "Ver bolsas",
  },
  {
    titulo: "El lino",
    texto:
      "Respira, cae y se arruga con gracia. Lo cortamos amplio para que acompañe el movimiento y combine con todo lo demás, también con lo que ya tienes en casa.",
    src: "/img/textura/lino-crudo.webp",
    alt: "Acercamiento a la trama de un lino crudo",
    href: "/coleccion/ropa",
    enlace: "Ver ropa",
  },
];

export default function NuestraHistoria() {
  return (
    <>
      <div className="relative h-[70svh] min-h-96 overflow-hidden text-white">
        <Paralaje>
          <Image src="/img/editorial/editorial-piel.webp" alt="" fill sizes="100vw" loading="eager" className="object-cover object-[70%_50%]" />
        </Paralaje>
        <Titulo as="h1" className="titular absolute bottom-8 left-5 text-5xl uppercase lg:bottom-12 lg:left-11 lg:text-7xl">
          Nuestra historia
        </Titulo>
      </div>
      <Lectura className="mx-auto max-w-3xl px-5 py-20 text-center text-2xl leading-snug text-olivo lg:py-28 lg:text-4xl">
        ELENNA nace de dos materiales que mejoran con el uso. Curtir, tejer y coser con calma, para que cada pieza dure.
      </Lectura>
      {capitulos.map((c, i) => (
        <section key={c.titulo} className="grid items-center lg:grid-cols-2">
          <Aparece efecto="cortina" className={`relative aspect-[4/5] overflow-hidden bg-lienzo ${i % 2 ? "lg:order-2" : ""}`}>
            <Image src={c.src} alt={c.alt} fill sizes="(min-width: 64rem) 50vw, 100vw" className="object-cover" />
          </Aparece>
          <div className="mx-auto max-w-md px-5 py-14">
            <Titulo className="titular text-5xl text-olivo">{c.titulo}</Titulo>
            <Aparece retraso={0.15}>
              <p className="mt-5 text-xl">{c.texto}</p>
              <Link href={c.href} className="etiqueta enlace mt-6 inline-block py-2">
                {c.enlace}
              </Link>
            </Aparece>
          </div>
        </section>
      ))}
    </>
  );
}
