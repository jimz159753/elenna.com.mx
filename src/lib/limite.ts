import "server-only";
import { headers } from "next/headers";

const intentos = new Map<string, { n: number; hasta: number }>();

/** Cuenta un intento de esta IP y dice si todavía está dentro del límite. Vive en memoria: se reinicia al desplegar. */
export async function dentroDelLimite(accion: string, maximo: number, minutos: number) {
  const ip = (await headers()).get("x-real-ip") ?? "local";
  const ahora = Date.now();
  if (intentos.size > 5000) for (const [k, v] of intentos) if (v.hasta < ahora) intentos.delete(k);
  const clave = `${accion}:${ip}`;
  const previo = intentos.get(clave);
  const actual = previo && previo.hasta > ahora ? previo : { n: 0, hasta: ahora + minutos * 60_000 };
  actual.n++;
  intentos.set(clave, actual);
  return actual.n <= maximo;
}
