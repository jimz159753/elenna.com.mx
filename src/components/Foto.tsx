import Image, { type ImageProps } from "next/image";

/** Foto de producto; si todavía no hay, muestra el logo en su lugar. */
export function Foto({ src, alt, ...props }: Omit<ImageProps, "src" | "fill"> & { src: string | null }) {
  if (src) return <Image src={src} alt={alt} fill {...props} />;
  return (
    <span role={alt ? "img" : undefined} aria-label={alt || undefined} className="absolute inset-0 flex items-center justify-center bg-lienzo">
      <span className="logo w-1/2 max-w-40 text-tinta/20" />
    </span>
  );
}
