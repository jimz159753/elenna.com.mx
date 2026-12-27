/**
 * Datos generales de la tienda.
 * Los marcados con "PROVISIONAL" son supuestos: confírmalos antes de publicar.
 */
export const sitio = {
  nombre: "ELENNA",
  url: "https://elenna.com.mx",
  descripcion: "Bolsas de piel con aire boho.",
  instagram: "https://instagram.com/elenna.com.mx",
  instagramUsuario: "@elenna.com.mx",
  /** Cámbialo a true al lanzar: mientras sea false, los buscadores no indexan la tienda. */
  publicada: false,
  /** PROVISIONAL. Importes en centavos. */
  envio: { costo: 180_00, gratisDesde: 2500_00, plazo: "de 5 a 8 días hábiles" },
  /** PROVISIONAL */
  diasParaCambios: 15,
} as const;

const formato = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  trailingZeroDisplay: "stripIfInteger",
});

/** Recibe centavos. */
export const precio = (centavos: number) => `${formato.format(centavos / 100)} MXN`;

export const calcularEnvio = (subtotal: number) =>
  subtotal === 0 || subtotal >= sitio.envio.gratisDesde ? 0 : sitio.envio.costo;
/** Sin "MXN", para que los importes del panel quepan en una línea en el celular. */
export const pesos = (centavos: number) => precio(centavos).replace(" MXN", "");
