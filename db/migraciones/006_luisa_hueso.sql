-- La Luisa que se cargó sin color es la de color hueso. Se completa la misma fila para conservar sus ventas.
update productos set color = 'hueso', imagen = '/img/productos/luisa-hueso.webp' where slug = 'luisa' and color is null;
