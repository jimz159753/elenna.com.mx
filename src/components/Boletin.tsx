"use client";

import Link from "next/link";
import { useState } from "react";

/** Pendiente: conectar con el servicio de correo que elija la marca. */
export function Boletin() {
  const [aviso, setAviso] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setAviso("Tienda en modo de prueba: el boletín aún no está conectado y tu correo no se guardó.");
      }}
      className="max-w-xl"
    >
      <label htmlFor="correo-boletin" className="text-2xl lg:text-[1.7rem]">
        Entérate antes que nadie de lo nuevo en piel y lino
      </label>
      <div className="mt-5 flex border-b border-tinta">
        <input
          id="correo-boletin"
          name="correo"
          type="email"
          required
          autoComplete="email"
          placeholder="Tu correo"
          className="min-w-0 flex-1 bg-transparent py-2 outline-none placeholder:text-gris"
        />
        <button type="submit" className="etiqueta px-2 py-3">
          Suscribirme
        </button>
      </div>
      <p className="mt-3 text-base text-gris">
        Consulta cómo tratamos tus datos en el{" "}
        <Link href="/legal/privacidad" className="enlace">
          aviso de privacidad
        </Link>
        .
      </p>
      <p role="status" className="mt-2 text-base text-olivo">
        {aviso}
      </p>
    </form>
  );
}
