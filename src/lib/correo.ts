import "server-only";

export type Correo = { to: string; subject: string; text: string; html?: string };

/** Resend envía los correos; sin sus dos variables, la tienda no manda ninguno. */
export const hayCorreo = () => Boolean(process.env.RESEND_API_KEY && process.env.CORREO_REMITENTE);

/** Manda hasta 100 correos. Con la misma `clave`, Resend no repite un envío durante 24 horas. */
export async function enviarCorreos(correos: Correo[], clave?: string) {
  const respuesta = await fetch("https://api.resend.com/emails/batch", {
    method: "POST",
    headers: {
      authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "content-type": "application/json",
      ...(clave && { "idempotency-key": clave }),
    },
    body: JSON.stringify(correos.map(({ to, ...c }) => ({ ...c, from: process.env.CORREO_REMITENTE, to: [to] }))),
    signal: AbortSignal.timeout(15_000),
  });
  if (!respuesta.ok) throw new Error(`Resend respondió ${respuesta.status}: ${await respuesta.text()}`);
}
