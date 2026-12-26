-- Personas que piden enterarse cuando una pieza agotada vuelva a tener existencias.
create table avisos_existencia (
  id           bigint generated always as identity primary key,
  producto_id  bigint not null references productos (id) on delete cascade,
  medio        text not null check (medio in ('correo', 'whatsapp')),
  contacto     text not null,              -- correo, o número con lada internacional y solo dígitos
  creado       timestamptz not null default now(),
  avisado      timestamptz                 -- null = pendiente
);
-- Un solo aviso pendiente por pieza y contacto.
create unique index avisos_existencia_pendientes on avisos_existencia (producto_id, medio, contacto) where avisado is null;
