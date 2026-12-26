/** Tipos y categorías del catálogo. Los productos se leen en src/lib/productos.ts */
export type Coleccion = "bolsas" | "ropa";

export type Producto = {
  slug: string;
  /** Agrupa los colores de una misma pieza. */
  modelo: string;
  nombre: string;
  coleccion: Coleccion;
  tipo: string | null;
  color: string | null;
  edicion: string;
  /** En centavos. */
  precio: number;
  descripcion: string;
  detalles: string[];
  tallas: string[] | null;
  imagen: string | null;
  escena: string | null;
  textura: string | null;
  /** Más fotos de la pieza, además de `imagen`. */
  fotos: string[];
  /** Piezas que quedan; null = sin límite. */
  existencias: number | null;
  agotado: boolean;
};

export const colores: Record<string, { nombre: string; hex: string }> = {
  camel: { nombre: "Camel", hex: "#a9683a" },
  negro: { nombre: "Negro", hex: "#2a2624" },
  olivo: { nombre: "Olivo", hex: "#5f5a35" },
  vino: { nombre: "Vino", hex: "#5e2426" },
  arena: { nombre: "Arena", hex: "#c9b394" },
  chocolate: { nombre: "Chocolate", hex: "#4e3223" },
  crudo: { nombre: "Crudo", hex: "#e6dcc8" },
  terracota: { nombre: "Terracota", hex: "#b0694a" },
  blanco: { nombre: "Blanco", hex: "#f0ece2" },
  hueso: { nombre: "Hueso", hex: "#d3c8b5" },
  rojo: { nombre: "Rojo", hex: "#a3211f" },
  morado: { nombre: "Morado", hex: "#432a4d" },
  cafe: { nombre: "Café", hex: "#7a5634" },
  "cafe-gamuza": { nombre: "Café gamuza", hex: "#8a5a2e" },
  "negro-gamuza": { nombre: "Negro gamuza", hex: "#232126" },
  verde: { nombre: "Verde", hex: "#4b4a35" },
  "verde-gamuza": { nombre: "Verde gamuza", hex: "#456a64" },
  piel: { nombre: "Piel", hex: "#a67c5f" },
};

export const tipos: Record<Coleccion, { id: string; nombre: string }[]> = {
  bolsas: [
    { id: "mano", nombre: "De mano" },
    { id: "hombro", nombre: "Al hombro" },
    { id: "cruzadas", nombre: "Cruzadas" },
  ],
  ropa: [
    { id: "vestidos", nombre: "Vestidos" },
    { id: "camisas", nombre: "Camisas y blusas" },
    { id: "partes-de-abajo", nombre: "Pantalones y faldas" },
    { id: "kimonos", nombre: "Kimonos" },
  ],
};

export const colecciones = {
  bolsas: {
    titulo: "Bolsas de piel",
    descripcion: "Bolsas de piel ELENNA: de mano, al hombro y cruzadas.",
    editorial: { src: "/img/editorial/mosaico-1.webp", alt: "Bolsa de piel camel sobre un pedestal rojo vino" },
  },
  ropa: {
    titulo: "Ropa de lino",
    descripcion: "Vestidos, camisas, faldas, pantalones y kimonos de lino ELENNA.",
    editorial: { src: "/img/editorial/duo-2.webp", alt: "Vestido y kimono de lino colgados en un perchero" },
  },
  todo: {
    titulo: "Toda la colección",
    descripcion: "Todas las piezas de piel y lino de ELENNA.",
    editorial: { src: "/img/editorial/mosaico-3.webp", alt: "Jarrón de barro con espigas secas frente a un arco" },
  },
} as const;

export type SlugColeccion = keyof typeof colecciones;
export const esColeccion = (s: string): s is SlugColeccion => Object.hasOwn(colecciones, s);

export const deColeccion = (productos: Producto[], slug: SlugColeccion) =>
  slug === "todo" ? productos : productos.filter((p) => p.coleccion === slug);

/** Un producto por modelo: el primero de cada uno. */
export const principales = (productos: Producto[]) =>
  productos.filter((p, i) => productos.findIndex((q) => q.modelo === p.modelo) === i);

/** Categorías que tienen al menos un producto. */
export const tiposCon = (productos: Producto[], coleccion: Coleccion) =>
  tipos[coleccion].filter((t) => productos.some((p) => p.coleccion === coleccion && p.tipo === t.id));

export const nombreCompleto = (p: Producto) =>
  p.color && colores[p.color] ? `${p.nombre}, ${colores[p.color].nombre.toLowerCase()}` : p.nombre;
