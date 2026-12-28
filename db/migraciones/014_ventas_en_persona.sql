-- Ventas hechas fuera de la tienda en línea; se registran a mano en /admin/inventario.
create table ventas_en_persona (
  id           bigint generated always as identity primary key,
  producto_id  bigint references productos (id) on delete set null,
  nombre       text not null,
  color        text,
  precio       integer not null check (precio > 0),   -- por pieza, en centavos
  cantidad     integer not null check (cantidad > 0),
  descontada   boolean not null,                      -- false si el producto estaba sin límite
  vendida      timestamptz not null default now(),
  anulada      timestamptz                            -- null = cuenta como venta
);
create index ventas_en_persona_vendida on ventas_en_persona (vendida);
