import type { MetadataRoute } from "next";
import { sitio } from "@/lib/sitio";

export default function robots(): MetadataRoute.Robots {
  return sitio.publicada
    ? { rules: { userAgent: "*", allow: "/", disallow: ["/checkout", "/favoritos", "/admin"] }, sitemap: `${sitio.url}/sitemap.xml` }
    : { rules: { userAgent: "*", disallow: "/" } };
}
