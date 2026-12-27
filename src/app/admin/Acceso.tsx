import Link from "next/link";
import { connection } from "next/server";
import { esAdmin, hayPanel } from "@/lib/admin";
import { hayBaseDeDatos } from "@/lib/db";
import { salir } from "./acciones";
import { Entrada } from "./Formularios";

export const Nota = ({ children }: { children: React.ReactNode }) => <p className="max-w-2xl text-xl">{children}</p>;

/** Lo que se muestra en lugar del panel cuando no se puede entrar, o null si la sesión es válida. */
export async function accesoCerrado() {
  await connection();
  if (!hayPanel())
    return (
      <Nota>
        El panel está cerrado. Para abrirlo, define la variable ADMIN_CLAVE en Railway con una clave de al menos 12
        caracteres.
      </Nota>
    );
  if (!hayBaseDeDatos()) return <Nota>El panel necesita una base de datos. Define DATABASE_URL.</Nota>;
  if (!(await esAdmin())) return <Entrada />;
  return null;
}

const secciones = [
  { ruta: "/admin", nombre: "Productos" },
  { ruta: "/admin/inventario", nombre: "Inventario" },
  { ruta: "/admin/pedidos", nombre: "Pedidos" },
  { ruta: "/admin/ventas", nombre: "Ventas" },
];

export function Navegacion({ actual }: { actual: string }) {
  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-x-6 border-b border-linea">
      <nav aria-label="Panel" className="flex flex-wrap gap-x-3.5 sm:gap-x-6">
        {secciones.map((s) => (
          <Link
            key={s.ruta}
            href={s.ruta}
            aria-current={s.ruta === actual ? "page" : undefined}
            className="etiqueta -mb-px flex min-h-11 items-center border-b border-transparent text-gris aria-[current]:border-tinta aria-[current]:text-tinta"
          >
            {s.nombre}
          </Link>
        ))}
      </nav>
      <form action={salir}>
        <button type="submit" className="etiqueta enlace min-h-11">
          Cerrar sesión
        </button>
      </form>
    </div>
  );
}
