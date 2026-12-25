import type { Metadata } from "next";
import { Suspense } from "react";
import { ListaFavoritos } from "./ListaFavoritos";

export const metadata: Metadata = { title: "Favoritos", robots: { index: false } };

export default function PaginaFavoritos() {
  return (
    <div className="px-3">
      <h1 className="titular px-2 pb-8 pt-10 text-4xl lg:text-5xl">Favoritos</h1>
      <Suspense fallback={<div className="min-h-[50vh]" />}>
        <ListaFavoritos />
      </Suspense>
    </div>
  );
}
