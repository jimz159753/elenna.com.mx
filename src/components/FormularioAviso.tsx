"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { pedirAviso } from "@/app/producto/[slug]/acciones";

const MEDIOS = [
  { id: "correo", nombre: "Correo" },
  { id: "whatsapp", nombre: "WhatsApp" },
] as const;

export function FormularioAviso({ slug, nombre }: { slug: string; nombre: string }) {
  const [medio, setMedio] = useState<"correo" | "whatsapp">("correo");
  const [contacto, setContacto] = useState("");
  const [estado, enviar, enviando] = useActionState(pedirAviso, { tipo: "inicial" });

  if (estado.tipo === "listo" || estado.tipo === "prueba")
    return (
      <div role="status" className="bg-lienzo px-5 py-6 text-center">
        <p className="text-2xl">{estado.tipo === "listo" ? "Listo, te avisaremos" : "Tienda en modo de prueba"}</p>
        <p className="mt-1 text-gris">
          {estado.tipo === "listo"
            ? `Te escribiremos por ${medio === "correo" ? "correo" : "WhatsApp"} cuando ${nombre} vuelva.`
            : "Tu contacto no se guardó."}
        </p>
      </div>
    );

  return (
    <form action={enviar} noValidate className="bg-lienzo px-5 py-5">
      <p className="text-2xl">Te avisamos cuando vuelva</p>
      <p className="mt-1 text-gris">{nombre} está agotada por ahora. Déjanos dónde escribirte.</p>
      <input type="hidden" name="slug" value={slug} />
      <fieldset className="mt-4 grid grid-cols-2 gap-1.5">
        <legend className="sr-only">¿Cómo te avisamos?</legend>
        {MEDIOS.map((m) => (
          <label
            key={m.id}
            className="etiqueta flex h-11 cursor-pointer items-center justify-center border border-linea bg-white has-checked:border-tinta has-checked:bg-tinta has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
          >
            <input
              type="radio"
              name="medio"
              value={m.id}
              checked={medio === m.id}
              onChange={() => {
                setMedio(m.id);
                setContacto("");
              }}
              className="sr-only"
            />
            {m.nombre}
          </label>
        ))}
      </fieldset>
      <label htmlFor="contacto-aviso" className="etiqueta mt-4 block text-gris">
        {medio === "correo" ? "Tu correo" : "Tu número de WhatsApp"}
      </label>
      <input
        key={medio}
        id="contacto-aviso"
        name="contacto"
        type={medio === "correo" ? "email" : "tel"}
        inputMode={medio === "correo" ? "email" : "tel"}
        autoComplete={medio === "correo" ? "email" : "tel"}
        placeholder={medio === "correo" ? "nombre@correo.com" : "10 dígitos"}
        value={contacto}
        onChange={(e) => setContacto(e.target.value)}
        aria-invalid={estado.tipo === "error"}
        aria-describedby="error-aviso"
        className="campo placeholder:text-gris"
      />
      <p id="error-aviso" role="alert" className="text-base text-[#9b2c1f]">
        {estado.tipo === "error" && <span className="block pt-2">{estado.mensaje}</span>}
        {estado.tipo === "disponible" && (
          <span className="block pt-2">¡Acaba de volver! Recarga la página para comprarla.</span>
        )}
      </p>
      <button type="submit" disabled={enviando} className="etiqueta boton mt-4 w-full">
        {enviando ? "Guardando" : "Avísenme"}
      </button>
      <p className="mt-3 text-base text-gris">
        Usaremos tu contacto solo para este aviso.{" "}
        <Link href="/legal/privacidad" className="enlace">
          Aviso de privacidad
        </Link>
      </p>
    </form>
  );
}
