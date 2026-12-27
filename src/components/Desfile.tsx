"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { nombreCompleto, type Producto } from "@/lib/catalogo";
import { gsap, ScrollTrigger, useDesplazamiento } from "@/lib/gsap";
import { Foto } from "./Foto";
import { Pausa, Reproducir } from "./Iconos";

/** Fila de productos que avanza sola y se acelera al desplazar la página, con botón de pausa. */
export function Desfile({ productos, repeticiones }: { productos: Producto[]; repeticiones: number }) {
  const [pausa, setPausa] = useState(false);
  const fila = useRef<HTMLDivElement>(null);
  const avance = useRef<gsap.core.Tween>(null);
  // Se detiene con el botón, con el cursor encima o al navegar con teclado.
  const motivos = useRef({ boton: false, cursor: false, foco: false });

  const detenido = () => Object.values(motivos.current).some(Boolean);
  const detener = (motivo: keyof typeof motivos.current, si: boolean) => {
    motivos.current[motivo] = si;
    if (avance.current) {
      gsap.to(avance.current, { timeScale: detenido() ? 0 : 1, duration: 0.6, ease: "power2.out", overwrite: true });
    }
  };

  useDesplazamiento(fila, (el) => {
    const tween = gsap.to(el, { xPercent: -50, duration: 60, ease: "none", repeat: -1 });
    tween.timeScale(detenido() ? 0 : 1);
    avance.current = tween;
    ScrollTrigger.create({
      trigger: el,
      start: "top bottom",
      end: "bottom top",
      onToggle: (s) => tween.paused(!s.isActive),
      onUpdate: (s) => {
        if (detenido()) return;
        const impulso = 1 + Math.min(Math.abs(s.getVelocity()) / 500, 4);
        if (impulso <= tween.timeScale()) return;
        tween.timeScale(impulso);
        gsap.to(tween, { timeScale: 1, duration: 1.4, ease: "power2.out", overwrite: true });
      },
    });
    return () => {
      gsap.killTweensOf(tween);
      avance.current = null;
    };
  });

  return (
    <div className="sin-barra relative overflow-hidden pb-12 motion-reduce:overflow-x-auto">
      <div
        ref={fila}
        className="flex w-max"
        onPointerEnter={(e) => e.pointerType === "mouse" && detener("cursor", true)}
        onPointerLeave={() => detener("cursor", false)}
        onFocus={(e) => e.target.matches(":focus-visible") && detener("foco", true)}
        onBlur={() => detener("foco", false)}
      >
        {Array.from({ length: repeticiones * 2 }, (_, copia) => (
          <ul key={copia} aria-hidden={copia > 0} className="flex shrink-0">
            {productos.map((p) => (
              <li key={p.slug}>
                <Link
                  href={`/producto/${p.slug}`}
                  tabIndex={copia ? -1 : undefined}
                  className="relative mx-2 block aspect-[4/5] w-36 lg:mx-5 lg:w-48"
                >
                  <Foto src={p.imagen} alt={nombreCompleto(p)} sizes="12rem" className="object-contain" />
                </Link>
              </li>
            ))}
          </ul>
        ))}
      </div>
      <button
        type="button"
        onClick={() => {
          setPausa(!pausa);
          detener("boton", !pausa);
        }}
        aria-label={pausa ? "Reanudar el movimiento" : "Pausar el movimiento"}
        className="absolute bottom-1 right-1 p-3 motion-reduce:hidden"
      >
        {pausa ? <Reproducir /> : <Pausa />}
      </button>
    </div>
  );
}
