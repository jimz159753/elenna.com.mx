/**
 * Productos de ejemplo: solo se usan al desarrollar sin base de datos (sin DATABASE_URL).
 * Las imágenes viven en /public/img y se llaman `<modelo>-<color>.webp`.
 */
import { colores, type Coleccion, type Producto } from "./catalogo";

type Modelo = {
  id: string;
  nombre: string;
  coleccion: Coleccion;
  tipo: string;
  precio: number;
  colores: string[];
  descripcion: string;
  detalles: string[];
};

const TALLAS = ["XS", "S", "M", "L", "XL"];

const modelos: Modelo[] = [
  {
    id: "nido",
    nombre: "Nido",
    coleccion: "bolsas",
    tipo: "hombro",
    precio: 4900_00,
    colores: ["camel", "arena", "chocolate", "negro"],
    descripcion:
      "Una tote de costados recogidos que se abre y se cierra con el cuerpo. Los cordones laterales cambian su silueta, de amplia a contenida.",
    detalles: ["Doble asa para llevar al hombro", "Cordones laterales ajustables", "Costura central vista"],
  },
  {
    id: "alma",
    nombre: "Alma",
    coleccion: "bolsas",
    tipo: "mano",
    precio: 5400_00,
    colores: ["camel", "negro", "vino", "olivo"],
    descripcion:
      "Estructura firme, solapa curva y un solo gesto dorado al frente. Alma acompaña los días que piden un poco más de forma.",
    detalles: ["Doble asa de mano", "Solapa con cierre dorado", "Pespunte en tono"],
  },
  {
    id: "luna",
    nombre: "Luna",
    coleccion: "bolsas",
    tipo: "hombro",
    precio: 4200_00,
    colores: ["chocolate", "camel", "olivo", "arena"],
    descripcion:
      "Media luna de piel que cae suave bajo el brazo. Sus pliegues nacen de las argollas y siguen el peso de lo que guardas.",
    detalles: ["Tirante ancho al hombro", "Argollas doradas", "Boca curva con pespunte"],
  },
  {
    id: "duna",
    nombre: "Duna",
    coleccion: "bolsas",
    tipo: "cruzadas",
    precio: 3600_00,
    colores: ["olivo", "camel", "negro", "vino"],
    descripcion:
      "Redonda, ligera y lista para salir. Una solapa amplia recorre la curva y se cierra con una lengüeta al frente.",
    detalles: ["Tirante largo para llevar cruzada", "Lengüeta con broche dorado", "Silueta circular"],
  },
  {
    id: "brisa",
    nombre: "Brisa",
    coleccion: "bolsas",
    tipo: "hombro",
    precio: 3900_00,
    colores: ["arena", "camel", "chocolate"],
    descripcion:
      "Un saco de piel fruncida que se cierra con un cordón. Relajada arriba, firme en la base.",
    detalles: ["Cierre de cordón con remates de piel", "Base reforzada", "Asa al hombro"],
  },
  {
    id: "sauce",
    nombre: "Sauce",
    coleccion: "bolsas",
    tipo: "cruzadas",
    precio: 3800_00,
    colores: ["camel", "chocolate", "olivo"],
    descripcion:
      "Flecos largos que se mueven al caminar, sobre un acabado mate y aterciopelado. La pieza más boho de la casa.",
    detalles: ["Doble capa de flecos", "Acabado tipo gamuza", "Broche dorado"],
  },
  {
    id: "vestido",
    nombre: "Vestido Marea",
    coleccion: "ropa",
    tipo: "vestidos",
    precio: 2650_00,
    colores: ["crudo", "terracota", "olivo"],
    descripcion:
      "Largo, en dos volantes y con lazo a la cintura. Marea se mueve sola en cuanto hay un poco de aire.",
    detalles: ["Tirantes finos", "Lazo a la cintura", "Falda en dos volantes"],
  },
  {
    id: "camisa",
    nombre: "Camisa Bruma",
    coleccion: "ropa",
    tipo: "camisas",
    precio: 1650_00,
    colores: ["crudo", "olivo", "terracota"],
    descripcion:
      "La camisa amplia de siempre, en lino. Abierta sobre un vestido, abotonada con pantalón o con las mangas dobladas.",
    detalles: ["Corte holgado", "Bolsillo al pecho", "Bajo redondeado"],
  },
  {
    id: "falda",
    nombre: "Falda Loma",
    coleccion: "ropa",
    tipo: "partes-de-abajo",
    precio: 1850_00,
    colores: ["olivo", "crudo", "terracota"],
    descripcion: "Vuelo generoso y cintura cómoda. Una falda larga para caminar sin prisa.",
    detalles: ["Cintura fruncida", "Volante inferior", "Largo al tobillo"],
  },
  {
    id: "kimono",
    nombre: "Kimono Médano",
    coleccion: "ropa",
    tipo: "kimonos",
    precio: 2200_00,
    colores: ["terracota", "crudo", "negro"],
    descripcion:
      "Una capa ligera de mangas anchas que termina cualquier conjunto. Se lleva abierto, sobre lino o sobre la piel.",
    detalles: ["Mangas amplias", "Vista frontal continua", "Se lleva abierto"],
  },
  {
    id: "blusa",
    nombre: "Blusa Salvia",
    coleccion: "ropa",
    tipo: "camisas",
    precio: 1450_00,
    colores: ["blanco", "arena", "olivo"],
    descripcion: "Mangas con volumen, escote en V y dos cordones para anudar o dejar caer.",
    detalles: ["Manga globo con puño", "Escote en V con cordones", "Corte recto"],
  },
  {
    id: "pantalon",
    nombre: "Pantalón Cauce",
    coleccion: "ropa",
    tipo: "partes-de-abajo",
    precio: 1750_00,
    colores: ["arena", "crudo", "negro"],
    descripcion: "Pierna ancha y caída recta, con cordón en la cintura para ajustarlo a tu manera.",
    detalles: ["Cintura elástica con cordón", "Bolsillos laterales", "Pierna ancha"],
  },
];

/** Una agotada y otra con pocas piezas, para ver esos dos casos. */
const existenciasDemo: Record<string, number> = { "duna-olivo": 0, "alma-camel": 2 };

/** Primero el color principal de cada modelo, luego el segundo, etc. */
export const productosDemo: Producto[] = [0, 1, 2, 3].flatMap((i) =>
  modelos
    .filter((m) => m.colores[i])
    .map(({ id, colores: disponibles, ...m }) => {
      const color = disponibles[i];
      const material = m.coleccion === "bolsas" ? "piel" : "lino";
      return {
        ...m,
        slug: `${id}-${color}`,
        modelo: id,
        color,
        edicion: `Edición ${material} ${colores[color].nombre.toLowerCase()}`,
        tallas: m.coleccion === "ropa" ? TALLAS : null,
        imagen: `/img/productos/${id}-${color}.webp`,
        escena: `/img/pdp/${id}-${color}.webp`,
        textura: `/img/textura/${material}-${color}.webp`,
        fotos: [],
        existencias: existenciasDemo[`${id}-${color}`] ?? null,
        agotado: existenciasDemo[`${id}-${color}`] === 0,
      };
    }),
);
