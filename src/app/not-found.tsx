import Link from "next/link";

export default function NoEncontrada() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 px-5 text-center">
      <h1 className="titular text-4xl lg:text-5xl">No encontramos esta página</h1>
      <Link href="/coleccion/todo" className="etiqueta boton">
        Ver la colección
      </Link>
    </div>
  );
}
