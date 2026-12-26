-- Andrea estaba registrada sin color ni fotos.
update productos set color = 'verde' where slug = 'andrea' and color is null;

-- Copia el precio y la descripción de Andrea.
insert into productos (slug, modelo, nombre, coleccion, tipo, color, precio, descripcion, detalles, tallas, activo, orden)
select 'andrea-' || c.color, modelo, nombre, coleccion, tipo, c.color, precio, descripcion, detalles, tallas, activo, orden
from productos, (values ('cafe-gamuza'), ('negro-gamuza'), ('negro'), ('morado'), ('cafe')) as c (color)
where slug = 'andrea'
on conflict (slug) do nothing;

-- Las fotos grandes llevan una "g" en el nombre: con el nombre anterior, los navegadores
-- seguirían mostrando hasta cuatro horas la versión reducida que ya guardaron.
update productos p
set imagen = format('/img/productos/%s-%s-g1.webp', p.modelo, p.color),
    fotos = array(select format('/img/productos/%s-%s-g%s.webp', p.modelo, p.color, n) from generate_series(2, f.total) n order by n)
from (values ('josefa', 'morado', 5), ('josefa', 'rojo', 5), ('josefa', 'negro', 4), ('carpeta', 'cafe', 5), ('carpeta', 'rojo', 3), ('andrea', 'verde', 3), ('andrea', 'cafe-gamuza', 2), ('andrea', 'negro-gamuza', 2), ('andrea', 'negro', 3), ('andrea', 'morado', 3), ('andrea', 'cafe', 4), ('lia', 'negro', 3)) as f (modelo, color, total)
where p.modelo = f.modelo and p.color = f.color;

-- Paris viene en varios tamaños: el tamaño va en el nombre y todas comparten modelo para mostrarse juntas.
-- La que estaba registrada, sin color ni fotos, queda como la grande negra.
update productos set nombre = 'Paris grande', color = 'negro' where slug = 'paris' and color is null;

insert into productos (slug, modelo, nombre, coleccion, tipo, color, precio, descripcion, detalles, tallas, activo, orden)
select v.slug, modelo, v.nombre, coleccion, tipo, v.color, precio, descripcion, detalles, tallas, activo, orden
from productos, (values ('paris-grande-piel', 'Paris grande', 'piel'), ('paris-grande-cafe', 'Paris grande', 'cafe'),
                        ('paris-grande-verde-gamuza', 'Paris grande', 'verde-gamuza'),
                        ('paris-chica-cafe', 'Paris chica', 'cafe')) as v (slug, nombre, color)
where productos.slug = 'paris'
on conflict (slug) do nothing;

update productos p
set imagen = format('/img/productos/%s-g1.webp', f.foto),
    fotos = array(select format('/img/productos/%s-g%s.webp', f.foto, n) from generate_series(2, f.total) n order by n)
from (values ('paris', 'paris-grande-negro', 4), ('paris-grande-piel', 'paris-grande-piel', 4), ('paris-grande-cafe', 'paris-grande-cafe', 4),
             ('paris-grande-verde-gamuza', 'paris-grande-verde-gamuza', 4), ('paris-chica-cafe', 'paris-chica-cafe', 4)) as f (slug, foto, total)
where p.slug = f.slug;
