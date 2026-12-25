// Aplica en orden las migraciones de db/migraciones que falten.
import { readdir, readFile } from "node:fs/promises";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Falta DATABASE_URL");
  process.exit(1);
}

const carpeta = new URL("./migraciones/", import.meta.url);
const sql = postgres(url, { max: 1, onnotice: () => {} });
try {
  await sql.begin(async (tx) => {
    // Evita que dos despliegues simultáneos migren a la vez.
    await tx`select pg_advisory_xact_lock(20261225)`;
    await tx`create table if not exists migraciones (nombre text primary key, aplicada timestamptz not null default now())`;
    const hechas = new Set((await tx`select nombre from migraciones`).map((m) => m.nombre));
    const archivos = (await readdir(carpeta)).filter((a) => a.endsWith(".sql")).sort();
    for (const nombre of archivos.filter((a) => !hechas.has(a))) {
      await tx.unsafe(await readFile(new URL(nombre, carpeta), "utf8"));
      await tx`insert into migraciones (nombre) values (${nombre})`;
      console.log(`Aplicada ${nombre}`);
    }
  });
  console.log("Base de datos al día");
} finally {
  await sql.end();
}
