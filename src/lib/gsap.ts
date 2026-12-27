"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useRef, useState, useSyncExternalStore, type RefObject } from "react";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);
gsap.defaults({ ease: "power3.out", duration: 1.1 });

export { gsap, ScrollTrigger, SplitText, useGSAP };

/** Quien pide menos movimiento en su dispositivo ve la tienda sin animaciones. */
export const CON_MOVIMIENTO = "(prefers-reduced-motion: no-preference)";

const sinCambios = () => () => {};

/** Verdadero si este componente llegó dibujado desde el servidor, es decir, si ya se veía antes de cargar el código. */
function useVinoDelServidor() {
  const hidratando = useSyncExternalStore(sinCambios, () => false, () => true);
  return useState(hidratando)[0];
}

type Entrada = {
  /** Crea la animación en pausa; se reproduce una sola vez, cuando el elemento entra en pantalla. */
  crear: (el: HTMLElement) => gsap.core.Animation;
  /** Consulta de medios que limita la animación, por ejemplo solo a escritorio. */
  medios?: string;
  /** Espera a que cargue la foto, para no animar un marco vacío. */
  esperarFoto?: boolean;
};

/** Avisa cuando la foto terminó de cargar, o a los 2.5 s para no dejar nunca un hueco. */
function alCargarFoto(img: HTMLImageElement | null, avisar: () => void) {
  if (!img || img.complete) return avisar();
  const listo = () => {
    limite.kill();
    img.removeEventListener("load", listo);
    img.removeEventListener("error", listo);
    avisar();
  };
  const limite = gsap.delayedCall(2.5, listo);
  img.addEventListener("load", listo);
  img.addEventListener("error", listo);
}

export function useEntrada(ref: RefObject<HTMLElement | null>, { crear, medios, esperarFoto }: Entrada) {
  const vinoDelServidor = useVinoDelServidor();
  // Next conserva las páginas visitadas: al volver a ellas, lo ya mostrado no se vuelve a animar.
  const hecha = useRef(false);

  useGSAP(() => {
    const el = ref.current;
    if (!el || hecha.current) return;
    gsap.matchMedia().add(medios ? `${CON_MOVIMIENTO} and ${medios}` : CON_MOVIMIENTO, () => {
      if (hecha.current) return;
      const { top, bottom } = el.getBoundingClientRect();
      if (vinoDelServidor && top < window.innerHeight && bottom > 0) {
        // Ya se estaba viendo: ocultarlo para animarlo causaría un parpadeo.
        hecha.current = true;
        return;
      }
      const animacion = crear(el);
      // IntersectionObserver y no ScrollTrigger: no depende de posiciones que cambian al filtrar o cargar productos.
      const vigia = new IntersectionObserver(
        ([e]) => {
          const quedoArriba = e.boundingClientRect.bottom < 0;
          if (!e.isIntersecting && !quedoArriba) return;
          hecha.current = true;
          vigia.disconnect();
          if (quedoArriba) animacion.progress(1);
          else if (esperarFoto) alCargarFoto(el.querySelector("img"), () => animacion.play());
          else animacion.play();
        },
        { rootMargin: "0px 0px -8% 0px" },
      );
      vigia.observe(el.closest("[data-grupo]") ?? el);
      return () => vigia.disconnect();
    });
  });
}

let vigilandoAltura = false;

/** Recalcula las posiciones de ScrollTrigger cuando la página cambia de alto. */
function vigilarAltura() {
  if (vigilandoAltura) return;
  vigilandoAltura = true;
  const refrescar = gsap.delayedCall(0.2, () => ScrollTrigger.refresh()).pause();
  new ResizeObserver(() => refrescar.restart(true)).observe(document.body);
}

/** Animaciones ligadas al desplazamiento de la página. */
export function useDesplazamiento(ref: RefObject<HTMLElement | null>, crear: (el: HTMLElement) => void | (() => void)) {
  useGSAP(() => {
    const el = ref.current;
    if (!el) return;
    vigilarAltura();
    gsap.matchMedia().add(CON_MOVIMIENTO, () => crear(el));
  });
}
