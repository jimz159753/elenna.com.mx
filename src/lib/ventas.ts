import "server-only";
import { db } from "./db";
import type { Entrega } from "./entregas";

const ZONA = "America/Mexico_City";

/** Cada periodo termina hoy y agrupa la gráfica por día, semana o mes completos. */
export const periodos = {
  "7": { nombre: "7 días", unidad: "day", grupo: "día", anteriores: "6 days", paso: "1 day" },
  "30": { nombre: "30 días", unidad: "day", grupo: "día", anteriores: "29 days", paso: "1 day" },
  "90": { nombre: "13 semanas", unidad: "week", grupo: "semana", anteriores: "12 weeks", paso: "1 week" },
  "365": { nombre: "12 meses", unidad: "month", grupo: "mes", anteriores: "11 months", paso: "1 month" },
} as const;
export type Periodo = keyof typeof periodos;

export type VentaProducto = {
  id: string; nombre: string; color: string | null; activo: boolean;
  piezas: number; importe: number;
};
/** Un producto vendido, con la hora en que se pagó o se registró. */
export type VentaDetalle = {
  fecha: Date; nombre: string; color: string | null;
  cantidad: number; importe: number; en_persona: boolean;
};
export const MAX_DETALLE = 500;

// Mercado Pago pone el prefijo ORDTST a las órdenes hechas con credenciales de prueba.
const marcaPrueba = () => db()`coalesce(p.mp_order_id like 'ORDTST%', false)`;

/** Ventas del periodo: en línea pagadas y en persona. Los importes son de productos, sin envío, en centavos. */
export async function leerVentas(periodo: Periodo, conPruebas: boolean) {
  const sql = db();
  const { unidad, anteriores, paso } = periodos[periodo];
  const primerDia = sql`(date_trunc(${unidad}, now() at time zone ${ZONA}) - ${anteriores}::interval)`;
  const esPrueba = marcaPrueba();
  const delPeriodo = sql`p.pagado >= ${primerDia} at time zone ${ZONA}`;
  const contado = sql`p.estado = 'pagado' and ${delPeriodo} ${conPruebas ? sql`` : sql`and not ${esPrueba}`}`;

  // Una fila por producto vendido, de los dos canales.
  const vendido = sql`(
    select l.producto_id, l.nombre, l.color, p.pagado as fecha, l.cantidad, l.cantidad::bigint * l.precio as importe, false as en_persona
    from pedidos p join pedido_lineas l on l.pedido_id = p.id where ${contado}
    union all
    select p.producto_id, p.nombre, p.color, p.vendida, p.cantidad, p.cantidad::bigint * p.precio, true
    from ventas_en_persona p
    where p.anulada is null and p.vendida >= ${primerDia} at time zone ${ZONA})`;

  const [productos, serie, [totales], detalle] = await Promise.all([
    sql<VentaProducto[]>`
      select pr.id, pr.nombre, pr.color, pr.activo,
             coalesce(v.piezas, 0)::int as piezas, coalesce(v.importe, 0)::float8 as importe
      from productos pr
      left join (select t.producto_id, sum(t.cantidad) as piezas, sum(t.importe) as importe
                 from ${vendido} t group by t.producto_id) v on v.producto_id = pr.id
      order by piezas desc, pr.orden, pr.id`,
    sql<{ inicio: string; piezas: number; importe: number; en_persona: number }[]>`
      select to_char(g.inicio, 'YYYY-MM-DD') as inicio,
             coalesce(v.piezas, 0)::int as piezas, coalesce(v.importe, 0)::float8 as importe,
             coalesce(v.en_persona, 0)::int as en_persona
      from generate_series(${primerDia}, now() at time zone ${ZONA}, ${paso}::interval) as g(inicio)
      left join (select date_trunc(${unidad}, t.fecha at time zone ${ZONA}) as inicio,
                        sum(t.cantidad) as piezas, sum(t.importe) as importe,
                        sum(t.cantidad) filter (where t.en_persona) as en_persona
                 from ${vendido} t group by 1) v on v.inicio = g.inicio
      order by g.inicio`,
    sql<{ pedidos: number; pruebas: number }[]>`
      select count(*) filter (where ${contado})::int as pedidos,
             count(*) filter (where p.estado = 'pagado' and ${delPeriodo} and ${esPrueba})::int as pruebas
      from pedidos p`,
    sql<VentaDetalle[]>`
      select t.fecha, t.nombre, t.color, t.cantidad, t.importe::float8 as importe, t.en_persona
      from ${vendido} t order by t.fecha desc, t.nombre, t.color limit ${MAX_DETALLE}`,
  ]);

  return {
    productos,
    serie,
    detalle,
    totalPedidos: totales.pedidos,
    pruebas: totales.pruebas,
    // De la serie y no de los productos: incluye piezas de productos que ya no existen.
    piezas: serie.reduce((n, s) => n + s.piezas, 0),
    piezasEnPersona: serie.reduce((n, s) => n + s.en_persona, 0),
    importe: serie.reduce((n, s) => n + s.importe, 0),
  };
}

export type VentaEnPersona = { id: string; nombre: string; color: string | null; precio: number; cantidad: number; vendida: Date };

export const MAX_EN_PERSONA = 20;

/** Las ventas en persona más recientes, sin las anuladas. */
export const leerVentasEnPersona = () => db()<VentaEnPersona[]>`
  select id, nombre, color, precio, cantidad, vendida from ventas_en_persona
  where anulada is null order by vendida desc, id desc limit ${MAX_EN_PERSONA}`;

export type PedidoVendido = {
  id: string; numero: string; estado: "pagado" | "reembolsado"; entrega: Entrega; pagado: Date; prueba: boolean; sin_existencias: boolean;
  nombre: string; apellidos: string; correo: string; telefono: string;
  calle: string; interior: string; colonia: string; cp: string; ciudad: string; estado_mx: string;
  subtotal: number; envio: number; total: number;
  lineas: { nombre: string; color: string | null; talla: string | null; precio: number; cantidad: number }[];
};

export const MAX_PEDIDOS = 50;

/**
 * Pedidos de cualquier fecha, para que ninguno quede sin enviar por ser anterior al periodo elegido.
 * Los que faltan por enviar salen del más antiguo al más reciente; los demás, al revés.
 */
export async function leerPedidos(entrega: Entrega | null, conPruebas: boolean) {
  const sql = db();
  const visibles = conPruebas ? sql`` : sql`and not ${marcaPrueba()}`;
  const antiguosPrimero = entrega === "pendiente" || entrega === "preparado";
  const [cuentas, [{ pruebas }], pedidos] = await Promise.all([
    sql<{ entrega: Entrega; n: number }[]>`
      select p.entrega, count(*)::int as n from pedidos p where p.estado = 'pagado' ${visibles} group by p.entrega`,
    sql<{ pruebas: number }[]>`
      select count(*)::int as pruebas from pedidos p
      where p.pagado is not null and p.estado in ('pagado', 'reembolsado') and ${marcaPrueba()}`,
    sql<PedidoVendido[]>`
      select p.id, p.numero, p.estado, p.entrega, p.pagado, p.sin_existencias, ${marcaPrueba()} as prueba,
             p.nombre, p.apellidos, p.correo, p.telefono, p.calle, p.interior, p.colonia, p.cp, p.ciudad, p.estado_mx,
             p.subtotal, p.envio, p.total,
             (select coalesce(json_agg(json_build_object('nombre', l.nombre, 'color', l.color, 'talla', l.talla,
                                                         'precio', l.precio, 'cantidad', l.cantidad) order by l.id), '[]')
              from pedido_lineas l where l.pedido_id = p.id) as lineas
      from pedidos p
      where p.pagado is not null
        and ${entrega ? sql`p.estado = 'pagado' and p.entrega = ${entrega}` : sql`p.estado in ('pagado', 'reembolsado')`}
        ${visibles}
      order by p.pagado ${antiguosPrimero ? sql`asc` : sql`desc`} limit ${MAX_PEDIDOS}`,
  ]);
  return { pedidos, pruebas, cuentas: Object.fromEntries(cuentas.map((c) => [c.entrega, c.n])) as Partial<Record<Entrega, number>> };
}
