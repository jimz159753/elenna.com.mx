-- Copia el precio y la descripción de Luisa.
insert into productos (slug, modelo, nombre, coleccion, tipo, color, precio, descripcion, detalles, tallas, imagen, fotos, activo, orden)
select 'luisa-negro', modelo, nombre, coleccion, tipo, 'negro', precio, descripcion, detalles, tallas,
       '/img/productos/luisa-negro-1.webp',
       array(select format('/img/productos/luisa-negro-%s.webp', n) from generate_series(2, 5) n order by n), activo, orden
from productos
where slug = 'luisa'
on conflict (slug) do nothing;
