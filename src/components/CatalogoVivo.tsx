"use client";

import { usePathname, useRouter } from "next/navigation";
import { startTransition, use, useEffect } from "react";

const CADA_MS = 30_000;

/** Mantiene al día las pestañas abiertas: si cambió algún producto, vuelve a pedir la página sin recargarla. */
export function CatalogoVivo({ version }: { version: Promise<string> }) {
  const actual = use(version);
  const router = useRouter();
  // El panel no se refresca solo para no pisar lo que se está escribiendo.
  const enPanel = usePathname().startsWith("/admin");

  useEffect(() => {
    if (enPanel) return;
    const revisar = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const r = await fetch("/api/catalogo", { cache: "no-store" });
        if (!r.ok) return;
        const { version: nueva } = (await r.json()) as { version: string };
        if (nueva !== actual) startTransition(() => router.refresh());
      } catch {
        // Sin conexión: se vuelve a intentar en la siguiente vuelta.
      }
    };
    const reloj = setInterval(revisar, CADA_MS);
    document.addEventListener("visibilitychange", revisar);
    return () => {
      clearInterval(reloj);
      document.removeEventListener("visibilitychange", revisar);
    };
  }, [actual, enPanel, router]);

  return null;
}
