import "server-only";
import postgres from "postgres";

const global = globalThis as { sqlElenna?: postgres.Sql };

export const hayBaseDeDatos = () => Boolean(process.env.DATABASE_URL);

/** Conexión única a PostgreSQL; se abre en la primera consulta. */
export function db() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Falta la variable DATABASE_URL");
  return (global.sqlElenna ??= postgres(url, { max: 10 }));
}
