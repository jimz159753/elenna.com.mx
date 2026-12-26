import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "elenna-admin";
const DURACION_S = 12 * 60 * 60;
const LARGO_MINIMO = 12;

const clave = () => process.env.ADMIN_CLAVE ?? "";
/** Sin una clave de al menos 12 caracteres, el panel queda cerrado. */
export const hayPanel = () => clave().length >= LARGO_MINIMO;

const resumen = (s: string) => createHash("sha256").update(s).digest();
const iguales = (a: string, b: string) => timingSafeEqual(resumen(a), resumen(b));
const firmar = (vence: string) => createHmac("sha256", clave()).update(`admin:${vence}`).digest("hex");

export const claveCorrecta = (intento: string) => hayPanel() && iguales(intento, clave());

export async function abrirSesion() {
  const vence = String(Date.now() + DURACION_S * 1000);
  (await cookies()).set(COOKIE, `${vence}.${firmar(vence)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/admin",
    maxAge: DURACION_S,
  });
}

export async function cerrarSesion() {
  (await cookies()).delete({ name: COOKIE, path: "/admin" });
}

export async function esAdmin() {
  const [vence, firma] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  return hayPanel() && Boolean(vence && firma) && iguales(firma, firmar(vence)) && Number(vence) > Date.now();
}
