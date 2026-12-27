import type { Entrega } from "@/lib/entregas";

/** Colores del panel. Siempre van junto a un texto que dice lo mismo. */
export const tonos = {
  naranja: "border-[#d98a3d] bg-[#fbe6cf] text-[#7d3f0c]",
  amarillo: "border-[#cfae2a] bg-[#f7eebf] text-[#5f4c06]",
  azul: "border-[#5b9bc4] bg-[#dcebf5] text-[#1f4e6e]",
  verde: "border-[#7fa653] bg-[#e1edd3] text-[#375518]",
  rojo: "border-[#cf5f4c] bg-[#f9dfda] text-[#8a2618]",
  gris: "border-[#a8a499] bg-[#eceae4] text-[#4a4840]",
} as const;
export type Tono = keyof typeof tonos;

export const tonoEntrega: Record<Entrega, Tono> = {
  pendiente: "naranja",
  preparado: "amarillo",
  enviado: "azul",
  entregado: "verde",
};

export function Insignia({ tono, children }: { tono: Tono; children: React.ReactNode }) {
  return <span className={`etiqueta inline-block whitespace-nowrap px-2 py-1 ${tonos[tono]}`}>{children}</span>;
}
