-- Hasta cuándo están apartadas las piezas de un pedido sin pagar; null = no aparta nada.
alter table pedidos add column apartado_hasta timestamptz;
-- El cliente ya eligió pagar en efectivo o por transferencia, o Mercado Pago está revisando el pago.
alter table pedidos add column pago_en_curso boolean not null default false;
-- Se pagó cuando ya no quedaban piezas suficientes.
alter table pedidos add column sin_existencias boolean not null default false;
-- Cuándo salió el correo de "vendiste" para la tienda; null = pendiente.
alter table pedidos add column venta_avisada timestamptz;
-- De las ventas anteriores no se manda un aviso atrasado.
update pedidos set venta_avisada = now() where pagado is not null;

create index pedidos_apartados on pedidos (apartado_hasta) where apartado_hasta is not null;
create index pedido_lineas_producto on pedido_lineas (producto_id);
