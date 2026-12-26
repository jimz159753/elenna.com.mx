-- En qué paso del envío va cada pedido pagado; se cambia a mano en /admin/ventas.
alter table pedidos add column entrega text not null default 'pendiente'
  check (entrega in ('pendiente', 'preparado', 'enviado', 'entregado'));
