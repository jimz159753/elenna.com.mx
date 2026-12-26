insert into productos (slug, modelo, nombre, coleccion, color, precio, imagen, fotos, orden)
select 'sobre-largo', 'sobre-largo', 'Sobre largo', 'bolsas', 'cafe', 110000, '/img/productos/sobre-largo-cafe-g1.webp',
       '{/img/productos/sobre-largo-cafe-g2.webp}', coalesce(max(orden), 0) + 1
from productos
on conflict (slug) do nothing;
