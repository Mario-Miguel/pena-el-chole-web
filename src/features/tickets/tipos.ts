// Tipos de tickets, proveedores y deudas. Los campos son los del contrato
// con el backend (backend/API.md y los DTO de invoice, supplier y supplierdebt).

import type { EntidadBase } from "@/api/client";

export type TipoTicket = "ticket" | "factura" | "albaran" | "otro";

/**
 * Línea de producto de un ticket. Se guarda tal cual en `items` (jsonb), así
 * que los tickets viejos pueden traer números como texto.
 */
export interface LineaTicket {
  nombre?: string | null;
  precio?: number | string | null;
  cantidad?: number | string | null;
  /** % de IVA. Vacío o no numérico cuenta como 21. */
  iva?: number | string | null;
  /** % de descuento sobre la base. */
  descuento?: number | string | null;
  precio_incluye_iva?: boolean | null;
}

/** Entidad `TicketFactura`. */
export interface TicketFactura extends EntidadBase {
  nombre: string | null;
  tipo: TipoTicket | (string & {}) | null;
  /** Nombre del proveedor (texto, no id). */
  proveedor: string | null;
  /** Día "2026-03-01"; al enviar, "" es null. */
  fecha: string | null;
  importe: number;
  integrante_id: string | null;
  integrante_nombre: string | null;
  carpeta: string | null;
  items: LineaTicket[];
  fotos: string[];
  notas: string | null;
  pagado: boolean;
  fecha_pago: string | null;
}

export type CategoriaProveedor =
  | "supermercado" | "ferreteria" | "bodega" | "material_obra"
  | "imprenta" | "hosteleria" | "servicio" | "otro";

/** Entidad `Proveedor` (catálogo de tiendas). */
export interface Proveedor extends EntidadBase {
  nombre: string;
  categoria?: CategoriaProveedor | null;
}

/** Entidad `DeudaProveedor`. El nombre del proveedor sale del catálogo. */
export interface DeudaProveedor extends EntidadBase {
  proveedor_id: string;
  concepto: string | null;
  importe: number;
  pagado: boolean;
  fecha_vencimiento: string | null;
  notas: string | null;
  /** Día en que se pagó ("2026-12-03"). Se pone al marcarla pagada y se borra al desmarcarla. */
  fecha_pago?: string | null;
}

/** Lo que se lee de `ItemCompra` (compras de la lista con foto de ticket). */
export interface ItemCompraConTicket extends EntidadBase {
  nombre: string | null;
  precio?: number | null;
  cantidad?: number | null;
  tienda_sugerida?: string | null;
  fecha_comprado?: string | null;
  fotos_ticket?: string[] | null;
}

/** Línea en el formulario: todo texto mientras se escribe. */
export interface LineaEditable {
  nombre: string;
  precio: string;
  cantidad: string;
  iva: string;
  descuento: string;
  precio_incluye_iva: boolean;
}

/** Estado del formulario de ticket. */
export interface FormularioTicket {
  nombre: string;
  tipo: string;
  proveedor: string;
  fecha: string;
  importe: string;
  integrante_id: string;
  integrante_nombre: string;
  carpeta: string;
  items: LineaEditable[];
  fotos: string[];
  notas: string;
  pagado: boolean;
  fecha_pago: string;
}

export type FiltroPago = "todos" | "pagado" | "pendiente";

export interface FiltrosTickets {
  busqueda: string;
  carpeta: string | null;
  tipo: string;
  pago: FiltroPago;
  proveedor: string;
  socio: string;
}
