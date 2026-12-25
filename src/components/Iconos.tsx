const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

type Props = { className?: string };

export const Corazon = ({ className = "size-4", lleno = false }: Props & { lleno?: boolean }) => (
  <svg {...base} className={className} fill={lleno ? "currentColor" : "none"}>
    <path d="M12 20S3.5 15 3.5 8.9A4.6 4.6 0 0 1 12 6.5a4.6 4.6 0 0 1 8.5 2.4C20.5 15 12 20 12 20z" />
  </svg>
);
export const Bolsa = ({ className = "size-4" }: Props) => (
  <svg {...base} className={className}>
    <path d="M4.5 8.5h15v12h-15zM8.5 8.5V7a3.5 3.5 0 0 1 7 0v1.5" />
  </svg>
);
export const Cerrar = ({ className = "size-5" }: Props) => (
  <svg {...base} className={className}>
    <path d="m5 5 14 14M19 5 5 19" />
  </svg>
);
export const Menu = ({ className = "size-6" }: Props) => (
  <svg {...base} className={className}>
    <path d="M3 8h18M3 16h18" />
  </svg>
);
export const Lupa = ({ className = "size-5" }: Props) => (
  <svg {...base} className={className}>
    <circle cx="10.5" cy="10.5" r="6.5" />
    <path d="m15.5 15.5 5 5" />
  </svg>
);
export const Flecha = ({ className = "size-6" }: Props) => (
  <svg {...base} className={className}>
    <path d="m9 5 7 7-7 7" />
  </svg>
);
export const Pausa = ({ className = "size-4" }: Props) => (
  <svg {...base} className={className}>
    <path d="M9 6v12M15 6v12" />
  </svg>
);
export const Reproducir = ({ className = "size-4" }: Props) => (
  <svg {...base} className={className}>
    <path d="M8 5.5v13l10.5-6.5z" />
  </svg>
);
