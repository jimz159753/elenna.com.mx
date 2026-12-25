import { connection } from "next/server";
import { db } from "@/lib/db";

/** Railway la consulta antes de dar por bueno un despliegue. */
export async function GET() {
  await connection();
  await db()`select 1 from productos limit 1`;
  return Response.json({ ok: true });
}
