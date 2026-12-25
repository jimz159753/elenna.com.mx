import Link from "next/link";
import { sitio } from "@/lib/sitio";
import { Boletin } from "./Boletin";

const columnas: [string, string][][] = [
  [
    ["/coleccion/bolsas", "Bolsas de piel"],
    ["/coleccion/ropa", "Ropa de lino"],
    ["/coleccion/todo", "Toda la colección"],
  ],
  [
    ["/nuestra-historia", "Nuestra historia"],
    ["/ayuda#envios", "Envíos"],
    ["/ayuda#cambios", "Cambios"],
    ["/ayuda#cuidados", "Cuidados"],
  ],
  [
    ["/legal/privacidad", "Aviso de privacidad"],
    ["/legal/terminos", "Términos y condiciones"],
    [sitio.instagram, "Instagram"],
  ],
];

export function Pie() {
  return (
    <footer className="mt-24 px-3 pb-6">
      <Boletin />
      <div className="etiqueta mt-14 grid grid-cols-2 gap-x-4 gap-y-8 border-t border-linea pb-16 pt-6 md:grid-cols-4">
        {columnas.map((enlaces) => (
          <ul key={enlaces[0][0]}>
            {enlaces.map(([href, nombre]) => (
              <li key={href}>
                <Link href={href} className="inline-block py-1.5 hover:underline">
                  {nombre}
                </Link>
              </li>
            ))}
          </ul>
        ))}
        <p className="py-1.5 text-gris md:text-right">México, precios en MXN</p>
      </div>
      <p className="etiqueta border-t border-linea pt-5 text-center">© {sitio.nombre}</p>
    </footer>
  );
}
