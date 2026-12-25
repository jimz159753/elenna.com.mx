"use client";

import { useEffect, useRef } from "react";

const lados = {
  derecha: "ml-auto h-dvh w-full max-w-md [--fuera:translateX(100%)]",
  izquierda: "mr-auto h-dvh w-full max-w-md [--fuera:translateX(-100%)]",
  arriba: "mb-auto w-full max-w-none max-h-dvh [--fuera:translateY(-100%)]",
};

/** <dialog> modal: el navegador se encarga del foco, la tecla Esc y el fondo inerte. */
export function Panel({
  abierto,
  alCerrar,
  lado,
  etiqueta,
  children,
}: {
  abierto: boolean;
  alCerrar: () => void;
  lado: keyof typeof lados;
  etiqueta: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (abierto && !d.open) d.showModal();
    if (!abierto && d.open) d.close();
  }, [abierto]);

  return (
    <dialog
      ref={ref}
      aria-label={etiqueta}
      onClose={alCerrar}
      onClick={(e) => e.target === e.currentTarget && alCerrar()}
      className={`panel max-h-none bg-white text-tinta ${lados[lado]}`}
    >
      {children}
    </dialog>
  );
}
