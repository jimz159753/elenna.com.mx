import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

const documentos: Record<string, string> = {
  privacidad: "Aviso de privacidad",
  terminos: "Términos y condiciones",
};

type Props = { params: Promise<{ doc: string }> };

export const generateStaticParams = () => Object.keys(documentos).map((doc) => ({ doc }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: documentos[(await params).doc], robots: { index: false } };
}

async function Documento({ params }: Props) {
  const titulo = documentos[(await params).doc];
  if (!titulo) notFound();
  return (
    <>
      <h1 className="titular pb-8 pt-12 text-5xl lg:pt-20 lg:text-6xl">{titulo}</h1>
      <p className="text-xl">
        Documento pendiente. Antes de abrir la tienda al público, aquí debe ir el texto definitivo con los datos de la
        empresa responsable.
      </p>
    </>
  );
}

export default function Legal({ params }: Props) {
  return (
    <div className="mx-auto min-h-[50vh] max-w-3xl px-5">
      <Suspense>
        <Documento params={params} />
      </Suspense>
    </div>
  );
}
