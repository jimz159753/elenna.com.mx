-- Las fotos grandes de Luisa hueso reemplazan a la primera, que era una versión reducida.
update productos
set imagen = '/img/productos/luisa-hueso-1.webp',
    fotos = array['/img/productos/luisa-hueso-2.webp', '/img/productos/luisa-hueso-3.webp', '/img/productos/luisa-hueso-4.webp']
where slug = 'luisa' and imagen = '/img/productos/luisa-hueso.webp';
