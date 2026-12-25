import "server-only";
import { MercadoPagoConfig, Order } from "mercadopago";

export const hayCobro = () => Boolean(process.env.MERCADOPAGO_ACCESS_TOKEN);

export function ordenes() {
  const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
  if (!accessToken) throw new Error("Falta la variable MERCADOPAGO_ACCESS_TOKEN");
  return new Order(new MercadoPagoConfig({ accessToken, options: { timeout: 15_000 } }));
}

/** Mercado Pago recibe los importes como texto con dos decimales. */
export const importe = (centavos: number) => (centavos / 100).toFixed(2);

/** Dirección pública de la tienda, para que Mercado Pago pueda regresar al cliente. */
export function urlTienda() {
  if (process.env.SITIO_URL) return process.env.SITIO_URL.replace(/\/$/, "");
  if (process.env.RAILWAY_PUBLIC_DOMAIN) return `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`;
  return "http://localhost:3000";
}
