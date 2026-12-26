-- Cuándo salió el correo con el ticket; null = pendiente.
alter table pedidos add column ticket_enviado timestamptz;
-- Los pedidos pagados antes de tener tickets no reciben uno atrasado.
update pedidos set ticket_enviado = now() where estado = 'pagado';
