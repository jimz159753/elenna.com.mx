-- Más fotos de la misma pieza, en el orden en que se muestran después de `imagen`.
alter table productos add column fotos text[] not null default '{}';

-- Las piezas cargadas sin color pasan a ser uno de sus colores, para conservar sus ventas.
update productos set color = 'rojo' where slug = 'josefa' and color is null;
update productos set color = 'cafe' where slug = 'carpeta' and color is null;

-- Los demás colores copian el precio y la descripción de su modelo.
insert into productos (slug, modelo, nombre, coleccion, tipo, color, precio, descripcion, detalles, tallas, activo, orden)
select m.slug || '-' || c.color, m.modelo, m.nombre, m.coleccion, m.tipo, c.color, m.precio, m.descripcion, m.detalles,
       m.tallas, m.activo, m.orden
from (values ('josefa', 'negro'), ('josefa', 'morado'), ('carpeta', 'rojo')) as c (slug, color)
join productos m on m.slug = c.slug
on conflict (slug) do nothing;

-- Archivos /img/productos/<modelo>-<color>-<número>.webp; la 1 es la principal.
update productos p
set imagen = format('/img/productos/%s-%s-1.webp', p.modelo, p.color),
    fotos = array(select format('/img/productos/%s-%s-%s.webp', p.modelo, p.color, n) from generate_series(2, f.total) n order by n)
from (values ('josefa', 'rojo', 8), ('josefa', 'negro', 4), ('josefa', 'morado', 5), ('carpeta', 'cafe', 5), ('carpeta', 'rojo', 3))
     as f (modelo, color, total)
where p.modelo = f.modelo and p.color = f.color and p.imagen is null;
