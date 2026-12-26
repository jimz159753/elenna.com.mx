import type { Metadata, Viewport } from "next";
import { Archivo, Cormorant_Garamond } from "next/font/google";
import { Suspense } from "react";
import { Cabecera } from "@/components/Cabecera";
import { CatalogoProvider } from "@/components/CatalogoProvider";
import { CatalogoVivo } from "@/components/CatalogoVivo";
import { PanelBolsa } from "@/components/PanelBolsa";
import { Pie } from "@/components/Pie";
import { obtenerProductos, versionCatalogo } from "@/lib/productos";
import { sitio } from "@/lib/sitio";
import "./globals.css";

const serif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  variable: "--fuente-serif",
});
const sans = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--fuente-sans" });

export const metadata: Metadata = {
  metadataBase: new URL(sitio.url),
  title: { default: "ELENNA | Bolsas de piel y ropa de lino", template: "%s | ELENNA" },
  description: sitio.descripcion,
  openGraph: { siteName: sitio.nombre, locale: "es_MX", type: "website", images: ["/img/editorial/hero.webp"] },
  robots: sitio.publicada ? undefined : { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" className={`${serif.variable} ${sans.variable}`}>
      <body>
        <a
          href="#contenido"
          className="etiqueta fixed left-2 top-2 z-50 -translate-y-20 bg-tinta px-4 py-3 text-white focus:translate-y-0"
        >
          Ir al contenido
        </a>
        <CatalogoProvider productos={obtenerProductos()}>
          <Suspense fallback={<div className="h-16" />}>
            <Cabecera />
          </Suspense>
          <main id="contenido">{children}</main>
          <Pie />
          <PanelBolsa />
          <Suspense>
            <CatalogoVivo version={obtenerProductos().then(versionCatalogo)} />
          </Suspense>
        </CatalogoProvider>
      </body>
    </html>
  );
}
