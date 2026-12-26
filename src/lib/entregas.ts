/** Pasos del envío de un pedido, en orden. Los ids son los de la columna pedidos.entrega. */
export const entregas = {
  pendiente: { nombre: "Por preparar", lista: "Por preparar" },
  preparado: { nombre: "Listo para enviar", lista: "Listos para enviar" },
  enviado: { nombre: "Enviado", lista: "Enviados" },
  entregado: { nombre: "Entregado", lista: "Entregados" },
} as const;
export type Entrega = keyof typeof entregas;

export const esEntrega = (valor: unknown): valor is Entrega => typeof valor === "string" && Object.hasOwn(entregas, valor);
