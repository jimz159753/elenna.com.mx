export type EstadoPedido =
  | { tipo: "inicial" }
  | { tipo: "error"; errores: Record<string, string>; valores: Record<string, string>; general?: string }
  | { tipo: "prueba"; total: number }
  | { tipo: "pagar"; url: string };

export type Campo = {
  id: string;
  nombre: string;
  auto: string;
  tipo?: string;
  modo?: "numeric" | "tel" | "email";
  ancho?: boolean;
  opcional?: boolean;
};

export const CAMPOS: Campo[] = [
  { id: "correo", nombre: "Correo", auto: "email", tipo: "email", modo: "email", ancho: true },
  { id: "nombre", nombre: "Nombre", auto: "given-name" },
  { id: "apellidos", nombre: "Apellidos", auto: "family-name" },
  { id: "telefono", nombre: "Teléfono", auto: "tel", tipo: "tel", modo: "tel", ancho: true },
  { id: "calle", nombre: "Calle y número", auto: "address-line1", ancho: true },
  { id: "interior", nombre: "Interior o referencias", auto: "address-line2", ancho: true, opcional: true },
  { id: "colonia", nombre: "Colonia", auto: "address-level3" },
  { id: "cp", nombre: "Código postal", auto: "postal-code", modo: "numeric" },
  { id: "ciudad", nombre: "Ciudad o municipio", auto: "address-level2" },
  { id: "estado", nombre: "Estado", auto: "address-level1" },
];

export const ESTADOS = [
  "Aguascalientes", "Baja California", "Baja California Sur", "Campeche", "Chiapas", "Chihuahua",
  "Ciudad de México", "Coahuila", "Colima", "Durango", "Estado de México", "Guanajuato", "Guerrero",
  "Hidalgo", "Jalisco", "Michoacán", "Morelos", "Nayarit", "Nuevo León", "Oaxaca", "Puebla", "Querétaro",
  "Quintana Roo", "San Luis Potosí", "Sinaloa", "Sonora", "Tabasco", "Tamaulipas", "Tlaxcala", "Veracruz",
  "Yucatán", "Zacatecas",
];
