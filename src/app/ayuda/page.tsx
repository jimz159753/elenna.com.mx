import type { Metadata } from "next";
import { precio, sitio } from "@/lib/sitio";

export const metadata: Metadata = { title: "Ayuda", description: "Envíos, cambios y cuidados de tus piezas ELENNA." };

// Políticas PROVISIONALES: los importes y plazos se editan en src/lib/sitio.ts
const temas = [
  {
    id: "envios",
    titulo: "Envíos",
    parrafos: [
      `Enviamos a todo México. La entrega estimada es ${sitio.envio.plazo}.`,
      `El envío cuesta ${precio(sitio.envio.costo)} y es gratis en compras desde ${precio(sitio.envio.gratisDesde)}.`,
    ],
  },
  {
    id: "cambios",
    titulo: "Cambios",
    parrafos: [
      `Tienes ${sitio.diasParaCambios} días a partir de la entrega para solicitar un cambio. La pieza debe estar sin uso y con sus etiquetas.`,
      `Escríbenos por Instagram, ${sitio.instagramUsuario}, con tu número de pedido.`,
    ],
  },
  {
    id: "cuidados",
    titulo: "Cuidados",
    parrafos: [
      "Piel: límpiala con un paño suave y seco. Si se moja, déjala secar a la sombra, sin calor directo.",
      "Lino: lava en frío, seca a la sombra y plancha todavía húmedo si lo prefieres liso.",
    ],
  },
];

export default function Ayuda() {
  return (
    <div className="mx-auto max-w-3xl px-5">
      <h1 className="titular pb-10 pt-12 text-5xl lg:pt-20 lg:text-6xl">Ayuda</h1>
      {temas.map((t) => (
        <section key={t.id} id={t.id} className="border-t border-linea py-8">
          <h2 className="mb-3 text-3xl text-olivo">{t.titulo}</h2>
          {t.parrafos.map((x) => (
            <p key={x} className="mt-2 text-xl">
              {x}
            </p>
          ))}
        </section>
      ))}
    </div>
  );
}
