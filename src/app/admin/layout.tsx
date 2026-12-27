/** Todo el panel comparte la clase "tablero" (globals.css): letra sans, fondo claro y campos con borde. */
export default function DisenoPanel({ children }: { children: React.ReactNode }) {
  return (
    <div className="tablero">
      <div className="mx-auto min-h-[60vh] max-w-5xl px-4 pb-16 sm:px-5">{children}</div>
    </div>
  );
}
