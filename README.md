# ELENNA

Tienda en línea de ELENNA (bolsas de piel y ropa de lino), hecha con Next.js 16, React 19, TypeScript y Tailwind CSS 4, PostgreSQL y Mercado Pago (Checkout Pro).

## Empezar

Necesitas Node.js 20.9 o superior.

```bash
npm install
npm run dev
```

Abre http://localhost:3000. Para la versión de producción: `npm run build` y `npm start`.

Sin base de datos, `npm run dev` muestra productos de ejemplo y el checkout no cobra. Para usar una base de datos,
copia `.env.example` como `.env.local`, llena `DATABASE_URL` y aplica las tablas:

```bash
node --env-file=.env.local db/migrar.mjs
```

## Variables

| Variable | Para qué |
| --- | --- |
| `DATABASE_URL` | Conexión a PostgreSQL. Obligatoria en producción. |
| `MERCADOPAGO_ACCESS_TOKEN` | Access Token de Mercado Pago. Sin él, el checkout queda en modo de prueba. |
| `MERCADOPAGO_WEBHOOK_SECRET` | Firma secreta de los Webhooks. Sin ella se rechazan los avisos de pago. |
| `SITIO_URL` | Dirección pública con dominio propio. En Railway se detecta sola si no se define. |
| `ADMIN_CLAVE` | Clave de 12 caracteres o más para entrar a `/admin`. Sin ella el panel queda cerrado. |
| `RESEND_API_KEY` y `CORREO_REMITENTE` | Correos con Resend: ticket de compra y avisos de piezas agotadas. Sin ellas no se manda ninguno. |
| `CORREO_VENTAS` | Correo de la tienda que recibe un aviso por cada venta en línea. Necesita las de Resend. |

En Mercado Pago, configura el Webhook con el evento "Order" y la dirección `https://TU-DOMINIO/api/mercadopago`.

## Railway

`railway.json` ya define la compilación, las migraciones previas a cada despliegue (`npm run migrar`) y la revisión de
salud (`/api/salud`). Hace falta un servicio PostgreSQL y la variable `DATABASE_URL=${{Postgres.DATABASE_URL}}`.

## Dónde cambiar cada cosa

| Qué | Dónde |
| --- | --- |
| Productos y precios | Panel `/admin` (tabla `productos`, importes en centavos) |
| Existencias | Panel `/admin/inventario` (columna `productos.existencias`) |
| Avisos de piezas agotadas | Panel `/admin/inventario` (tabla `avisos_existencia`) |
| Ticket de compra | `src/lib/ticket.ts` |
| Aviso de venta a la tienda | `src/lib/aviso-venta.ts` |
| Cuánto se aparta una pieza mientras se paga | `src/lib/apartados.ts` (30 minutos) y `src/lib/pedidos.ts` (efectivo y transferencia) |
| Ventas en persona | Panel `/admin/inventario` (tabla `ventas_en_persona`) |
| Ventas por producto | Panel `/admin/estadisticas` (`src/lib/ventas.ts`) |
| Pedidos pagados y estatus de los envíos | Panel `/admin/pedidos` (`src/lib/entregas.ts`, columna `pedidos.entrega`) |
| Pedidos | Tablas `pedidos` y `pedido_lineas` |
| Cambios de estructura | Un archivo nuevo en `db/migraciones`; no edites los ya aplicados |
| Categorías y colores | `src/lib/catalogo.ts` |
| Envío, plazos, cambios, Instagram, dominio | `src/lib/sitio.ts` |
| Portada | `src/app/page.tsx` |
| Colores, tipografía y botones | `src/app/globals.css` |
| Animaciones (GSAP) | `src/components/Movimiento.tsx`, `src/lib/gsap.ts` |
| Pedido y cobro | `src/app/checkout/acciones.ts`, `src/lib/pedidos.ts` |

### Imágenes

Cada producto tiene tres fotos opcionales en proporción 4:5: `imagen` (la pieza sola), `escena` (ambiente) y `textura`
(acercamiento). Guarda el archivo en `public/img` y escribe su ruta en la tabla, por ejemplo `/img/productos/luisa.webp`.
Si falta la foto, la tienda muestra el logo. La columna `fotos` guarda más vistas de la pieza, en orden.

## Antes de publicar

- [ ] Completar fotos, descripciones, colores y tallas de los productos, y cambiar las fotos provisionales de portada.
- [ ] Confirmar costo de envío, plazos y política de cambios (`src/lib/sitio.ts`).
- [ ] Hacer una compra con credenciales de prueba de Mercado Pago y después cambiar a las de producción.
- [ ] Conectar el boletín (`src/components/Boletin.tsx`).
- [ ] Escribir el aviso de privacidad y los términos (`src/app/legal/[doc]/page.tsx`).
- [ ] Poner `publicada: true` en `src/lib/sitio.ts` para que los buscadores indexen la tienda.
