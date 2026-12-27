"use client";

import { useRef } from "react";
import { gsap, SplitText, useDesplazamiento, useEntrada } from "@/lib/gsap";

type Etiqueta = "div" | "li" | "section" | "p";

const efectos = {
  /** Sube y aparece. */
  subir: (el: HTMLElement, delay: number) =>
    gsap.from(el, { y: 44, opacity: 0, delay, paused: true, clearProps: "transform,opacity" }),
  /** Aparece despacio, sin moverse de su lugar. */
  fundido: (el: HTMLElement, delay: number) =>
    gsap.from(el, { opacity: 0, delay, duration: 0.8, ease: "power1.out", paused: true, clearProps: "opacity" }),
  /** Descubre la foto de abajo hacia arriba mientras se aleja un poco. Anima el primer hijo, no el marco. */
  cortina: (el: HTMLElement, delay: number) =>
    gsap.fromTo(
      el.firstElementChild,
      // No llega a 100%: el navegador no descarga una foto diferida que está recortada por completo.
      { clipPath: "inset(99.8% 0% 0% 0%)", scale: 1.18 },
      {
        clipPath: "inset(0% 0% 0% 0%)",
        scale: 1,
        delay,
        duration: 1.5,
        ease: "expo.out",
        paused: true,
        clearProps: "clipPath,transform",
      },
    ),
};

/** Muestra su contenido al entrar en pantalla. Dentro de un [data-grupo], espera a que entre el grupo. */
export function Aparece({
  as = "div",
  efecto = "subir",
  retraso = 0,
  medios,
  className,
  children,
}: {
  as?: Etiqueta;
  efecto?: keyof typeof efectos;
  /** Segundos de espera, para escalonar elementos vecinos. */
  retraso?: number;
  medios?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  useEntrada(ref, { crear: (el) => efectos[efecto](el, retraso), medios, esperarFoto: efecto === "cortina" });
  const Tag = as as "div";
  return (
    <Tag ref={ref as React.RefObject<HTMLDivElement | null>} className={className}>
      {children}
    </Tag>
  );
}

/** Titular cuyas palabras suben desde detrás de una línea. Solo acepta texto: SplitText reescribe su contenido. */
export function Titulo({
  as = "h2",
  retraso = 0,
  className,
  children,
}: {
  as?: "h1" | "h2" | "span";
  retraso?: number;
  className?: string;
  children: string;
}) {
  const ref = useRef<HTMLElement>(null);
  useEntrada(ref, { crear: (el) => subirPalabras(el, { delay: retraso, paused: true }) });
  const Tag = as as "h2";
  return (
    <Tag ref={ref as React.RefObject<HTMLHeadingElement | null>} className={className}>
      {children}
    </Tag>
  );
}

export function subirPalabras(el: Element, opciones: gsap.TweenVars = {}) {
  const partes = SplitText.create(el, { type: "words", mask: "words", wordsClass: "palabra", aria: "none" });
  return gsap.from(partes.words, {
    yPercent: 115,
    duration: 1.3,
    ease: "power4.out",
    stagger: 0.09,
    onComplete: () => partes.revert(),
    ...opciones,
  });
}

/** Foto que se mueve más lento que la página. El contenedor debe recortar con overflow-hidden. */
export function Paralaje({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useDesplazamiento(ref, (el) => {
    gsap.fromTo(
      el,
      { yPercent: -7 },
      {
        yPercent: 7,
        ease: "none",
        scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true },
      },
    );
  });
  // 9% de sobra por lado: cubre el 7% de recorrido (medido sobre el alto ya ampliado).
  return (
    <div ref={ref} className="absolute inset-x-0 -inset-y-[9%]">
      {children}
    </div>
  );
}

/** Pieza de un collage que sube a su propio ritmo; `recorrido` en rem. */
export function Flota({
  recorrido,
  className,
  children,
}: {
  recorrido: number;
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useDesplazamiento(ref, (el) => {
    gsap.fromTo(
      el,
      { y: `${recorrido}rem` },
      {
        y: `${-recorrido}rem`,
        ease: "none",
        scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: 0.6 },
      },
    );
  });
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/** Frase que se va entintando palabra por palabra conforme se lee. */
export function Lectura({ className, children }: { className?: string; children: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useDesplazamiento(ref, (el) => {
    const partes = SplitText.create(el, { type: "words", aria: "none" });
    gsap.from(partes.words, {
      opacity: 0.18,
      ease: "none",
      stagger: 0.1,
      scrollTrigger: { trigger: el, start: "top 85%", end: "bottom 50%", scrub: 0.4 },
    });
    return () => partes.revert();
  });
  return (
    <p ref={ref} className={className}>
      {children}
    </p>
  );
}

/** Portada: el texto entra al cargar y la foto se queda atrás al bajar. */
export function EscenaPortada({ className, children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const presentada = useRef(false);
  useDesplazamiento(ref, (el) => {
    const uno = (s: string) => el.querySelector<HTMLElement>(s)!;
    if (!presentada.current) {
      presentada.current = true;
      // Desde aquí manda GSAP; antes, el CSS mantiene oculto el texto para que no parpadee.
      el.dataset.lista = "";
      subirPalabras(uno("[data-titulo]"), { delay: 0.15 });
      gsap.from(el.querySelectorAll("[data-linea]"), { y: 24, opacity: 0, delay: 0.5, stagger: 0.14, clearProps: "all" });
    }
    const scrollTrigger = { trigger: el, start: "top top", end: "bottom top", scrub: true };
    gsap.to(uno("[data-foto]"), { yPercent: 16, ease: "none", scrollTrigger });
    gsap.to(uno("[data-texto]"), {
      yPercent: -35,
      opacity: 0,
      ease: "none",
      scrollTrigger: { ...scrollTrigger, end: "75% top" },
    });
  });
  return (
    <section ref={ref} className={`escena-portada ${className ?? ""}`}>
      {children}
    </section>
  );
}
