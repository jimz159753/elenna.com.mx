insert into productos (slug, modelo, nombre, coleccion, color, precio, imagen, fotos, orden)
select 'lia', 'lia', 'Lia', 'bolsas', 'negro', 130000, '/img/productos/lia-negro-1.webp',
       '{/img/productos/lia-negro-2.webp,/img/productos/lia-negro-3.webp}', coalesce(max(orden), 0) + 1
from productos
on conflict (slug) do nothing;
