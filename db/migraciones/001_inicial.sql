-- Los importes se guardan en centavos.
create table productos (
  id           bigint generated always as identity primary key,
  slug         text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  modelo       text not null,              -- agrupa los colores de una misma pieza
  nombre       text not null,
  coleccion    text not null check (coleccion in ('bolsas', 'ropa')),
  tipo         text,                       -- id de categoría, ver src/lib/catalogo.ts
  color        text,                       -- id de color, ver src/lib/catalogo.ts
  precio       integer not null check (precio > 0),
  descripcion  text not null default '',
  detalles     text[] not null default '{}',
  tallas       text[],                     -- null si la pieza no lleva talla
  imagen       text,                       -- pieza sola
  escena       text,                       -- foto de ambiente
  textura      text,                       -- acercamiento
  existencias  integer check (existencias >= 0), -- null = sin límite
  activo       boolean not null default true,
  orden        integer not null default 0,
  creado       timestamptz not null default now()
);

create table pedidos (
  id            uuid primary key default gen_random_uuid(),
  numero        bigint generated always as identity unique,
  estado        text not null default 'pendiente'
                check (estado in ('pendiente', 'pagado', 'fallido', 'cancelado', 'reembolsado')),
  correo        text not null,
  nombre        text not null,
  apellidos     text not null,
  telefono      text not null,
  calle         text not null,
  interior      text not null default '',
  colonia       text not null,
  cp            text not null,
  ciudad        text not null,
  estado_mx     text not null,
  subtotal      integer not null,
  envio         integer not null,
  total         integer not null,
  mp_order_id   text unique,
  mp_estado     text,
  creado        timestamptz not null default now(),
  pagado        timestamptz
);

create table pedido_lineas (
  id           bigint generated always as identity primary key,
  pedido_id    uuid not null references pedidos (id) on delete cascade,
  producto_id  bigint references productos (id) on delete set null,
  nombre       text not null,
  color        text,
  talla        text,
  precio       integer not null,
  cantidad     integer not null check (cantidad > 0)
);
create index pedido_lineas_pedido on pedido_lineas (pedido_id);
