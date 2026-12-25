import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { hayCobro } from "@/lib/mercadopago";
import { Formulario } from "./Formulario";

export const metadata: Metadata = { title: "Finalizar compra", robots: { index: false } };

async function Contenido() {
  await connection();
  return <Formulario cobroActivo={hayCobro()} />;
}

export default function Checkout() {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <Contenido />
    </Suspense>
  );
}
