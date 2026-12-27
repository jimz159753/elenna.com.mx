import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: { formats: ["image/avif", "image/webp"], qualities: [75, 85] },
  // Todavía no hay ropa a la venta; al tenerla, quita esto y regresa "ropa" a `colecciones` y al menú.
  redirects: async () => [
    { source: "/coleccion/ropa", destination: "/coleccion/bolsas", permanent: false },
    { source: "/admin/ventas", destination: "/admin/estadisticas", permanent: false },
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
