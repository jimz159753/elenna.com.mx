"use client";

import { useEffect } from "react";
import { vaciarBolsa } from "@/lib/tienda";

/**
 * Vacía la bolsa una sola vez por pedido pagado: volver a abrir la página del pedido
 * no borra lo que se haya agregado después.
 */
export function VaciarBolsa() {
  useEffect(() => {
    const clave = `elenna-pagado:${window.location.pathname}`;
    if (localStorage.getItem(clave)) return;
    localStorage.setItem(clave, "1");
    vaciarBolsa();
  }, []);
  return null;
}
