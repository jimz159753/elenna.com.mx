-- Andrea estaba registrada sin color ni fotos.
update productos set color = 'verde' where slug = 'andrea' and color is null;

-- Las fotos grandes llevan una "g" en el nombre: con el nombre anterior, los navegadores
-- seguirían mostrando hasta cuatro horas la versión reducida que ya guardaron.
update productos p
set imagen = format('/img/productos/%s-%s-g1.webp', p.modelo, p.color),
    fotos = array(select format('/img/productos/%s-%s-g%s.webp', p.modelo, p.color, n) from generate_series(2, f.total) n order by n)
from (values ('josefa', 'morado', 5), ('josefa', 'rojo', 5), ('josefa', 'negro', 4), ('carpeta', 'cafe', 5), ('carpeta', 'rojo', 3), ('andrea', 'verde', 3)) as f (modelo, color, total)
where p.modelo = f.modelo and p.color = f.color;
