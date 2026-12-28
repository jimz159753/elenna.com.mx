import { conColor } from "@/lib/catalogo";
import { pesos } from "@/lib/sitio";
import { MAX_DETALLE, periodos, type Periodo, type VentaDetalle } from "@/lib/ventas";

type Punto = { inicio: string; piezas: number; importe: number };

const piezas = (n: number) => (n === 1 ? "1 pieza" : `${n} piezas`);
// Las fechas de la serie ya vienen en hora de México y sin hora: se leen y escriben en UTC.
const formato = (opciones: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("es-MX", { ...opciones, timeZone: "UTC" });
const dia = formato({ day: "numeric", month: "short" });
const mes = formato({ month: "short" });
const mesLargo = formato({ month: "long", year: "numeric" });

const fechaHora = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Mexico_City" });

const MARCAS_FECHA = 6;

/** Escala que empieza en cero, con números enteros y cuatro divisiones como máximo. */
function escala(maximo: number) {
  let paso = 1;
  for (let base = 1; maximo / paso > 4; base *= 10) {
    paso = [base, 2 * base, 5 * base, 10 * base].find((p) => maximo / p <= 4) ?? 10 * base;
  }
  return Array.from({ length: Math.ceil(maximo / paso) + 1 }, (_, i) => i * paso);
}

/** Curva suave que pasa por todos los puntos sin inventar valores mayores o menores entre ellos. */
function curva(p: { x: number; y: number }[]) {
  const pendiente = p.slice(1).map((b, i) => (b.y - p[i].y) / (b.x - p[i].x));
  const tangente = p.map((_, i) => {
    const antes = pendiente[i - 1];
    const despues = pendiente[i];
    return antes * despues > 0 ? (2 * antes * despues) / (antes + despues) : 0;
  });
  return p
    .map((b, i) => {
      if (i === 0) return `M${b.x},${b.y}`;
      const a = p[i - 1];
      const t = (b.x - a.x) / 3;
      return `C${a.x + t},${a.y + t * tangente[i - 1]} ${b.x - t},${b.y - t * tangente[i]} ${b.x},${b.y}`;
    })
    .join("");
}

export function Grafica({ serie, detalle, periodo }: { serie: Punto[]; detalle: VentaDetalle[]; periodo: Periodo }) {
  const { unidad, grupo } = periodos[periodo];
  const maximo = Math.max(...serie.map((s) => s.piezas));
  const corta = (inicio: string) => (unidad === "month" ? mes : dia).format(new Date(inicio));
  const nombrar = (inicio: string) =>
    unidad === "month"
      ? mesLargo.format(new Date(inicio))
      : unidad === "week"
        ? `Semana del ${corta(inicio)}`
        : corta(inicio);

  if (maximo === 0)
    return (
      <figure className="mt-4 border border-linea bg-white p-4 sm:p-6">
        <figcaption className="text-lg font-semibold">Piezas vendidas por {grupo}</figcaption>
        <p className="pt-3 text-gris">Todavía no hay ventas en este periodo.</p>
      </figure>
    );

  const marcas = escala(maximo);
  const tope = marcas[marcas.length - 1];
  const puntos = serie.map((s, i) => ({ x: ((i + 0.5) / serie.length) * 100, y: 100 - (s.piezas / tope) * 100 }));
  const linea = curva(puntos);
  const cadaCuantas = Math.ceil(serie.length / MARCAS_FECHA);
  const mejor = serie.findIndex((s) => s.piezas === maximo);

  return (
    <figure className="mt-4 border border-linea bg-white p-4 sm:p-6">
      <figcaption>
        <span className="block text-lg font-semibold">Piezas vendidas por {grupo}</span>
        <span className="block pt-1 text-gris">
          Lo más alto: {piezas(maximo)}, {nombrar(serie[mejor].inicio).toLowerCase()}
        </span>
      </figcaption>

      <div className="mt-10 grid grid-cols-[auto_1fr] gap-x-3">
        <div aria-hidden className="relative w-6 text-right text-sm tabular-nums text-gris">
          {marcas.map((m) => (
            <span key={m} className="absolute right-0 translate-y-1/2" style={{ bottom: `${(m / tope) * 100}%` }}>
              {m}
            </span>
          ))}
        </div>
        <div className="relative h-56 md:h-72">
          {marcas.map((m) => (
            <span
              key={m}
              aria-hidden
              className={`absolute inset-x-0 border-t ${m === 0 ? "border-gris" : "border-linea"}`}
              style={{ bottom: `${(m / tope) * 100}%` }}
            />
          ))}
          <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible text-olivo">
            <defs>
              <linearGradient id="relleno-ventas" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="currentColor" stopOpacity="0.4" />
                <stop offset="1" stopColor="currentColor" stopOpacity="0.04" />
              </linearGradient>
            </defs>
            <path d={`${linea}L${puntos[puntos.length - 1].x},100L${puntos[0].x},100Z`} fill="url(#relleno-ventas)" />
            <path
              d={linea}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <ol className="absolute inset-0 flex">
            {serie.map((s, i) => (
              <li
                key={s.inicio}
                tabIndex={0}
                aria-label={`${nombrar(s.inicio)}: ${piezas(s.piezas)}, ${pesos(s.importe)}`}
                className="group relative min-w-0 flex-1 outline-none"
              >
                <span
                  aria-hidden
                  className="absolute inset-y-0 left-1/2 hidden border-l border-gris group-hover:block group-focus:block"
                />
                <span
                  aria-hidden
                  className={`absolute left-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-olivo ring-2 ring-white group-hover:block group-focus:block ${i === mejor ? "" : "hidden"}`}
                  style={{ top: `${puntos[i].y}%` }}
                />
                <span
                  aria-hidden
                  className={`pointer-events-none absolute bottom-full z-10 mb-2 hidden whitespace-nowrap bg-tinta px-3.5 py-2.5 text-white group-hover:block group-focus:block ${i < serie.length / 2 ? "left-0" : "right-0"}`}
                >
                  <span className="etiqueta block text-arena">{nombrar(s.inicio)}</span>
                  <span className="block pt-1 text-base font-semibold">{piezas(s.piezas)}</span>
                  {pesos(s.importe)}
                </span>
              </li>
            ))}
          </ol>
        </div>
        <div aria-hidden className="relative col-start-2 mt-2 h-6 text-sm text-gris">
          {serie.map(
            (s, i) =>
              (serie.length - 1 - i) % cadaCuantas === 0 && (
                <span key={s.inicio} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${puntos[i].x}%` }}>
                  {corta(s.inicio)}
                </span>
              ),
          )}
        </div>
      </div>

      <details className="pt-2">
        <summary className="etiqueta enlace py-3.5">Ver los números</summary>
        <table className="mt-2 w-full text-left tabular-nums">
          <thead>
            <tr className="etiqueta border-b border-tinta text-gris">
              <th scope="col" className="py-2 pr-4 font-medium">Fecha y hora</th>
              <th scope="col" className="py-2 pr-4 font-medium">Producto</th>
              <th scope="col" className="py-2 pr-4 text-right font-medium">Piezas</th>
              <th scope="col" className="py-2 text-right font-medium">Importe</th>
            </tr>
          </thead>
          <tbody>
            {detalle.map((v, i) => (
              <tr key={i} className="border-b border-linea align-top">
                <td className="py-2 pr-4">{fechaHora.format(v.fecha)}</td>
                <th scope="row" className="py-2 pr-4 font-medium">
                  {conColor(v)}
                  <span className="block text-sm font-normal text-gris">{v.en_persona ? "En persona" : "En línea"}</span>
                </th>
                <td className="py-2 pr-4 text-right">{v.cantidad}</td>
                <td className="py-2 text-right">{pesos(v.importe)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {detalle.length === MAX_DETALLE && <p className="pt-3 text-gris">Se muestran las {MAX_DETALLE} ventas más recientes.</p>}
      </details>
    </figure>
  );
}
