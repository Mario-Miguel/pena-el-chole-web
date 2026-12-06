// Tipos de tickets, proveedores y deudas. Los campos son los del contrato
// con el backend (backend/API.md y los DTO de invoice, supplier y supplierdebt).

import type { EntityBase } from "@/api/client";

export type TicketType = "ticket" | "factura" | "albaran" | "otro";

/**
 * Línea de producto de un ticket. Se guarda tal cual en `items` (jsonb), así
 * que los tickets viejos pueden traer números como texto.
 */
export interface TicketLine {
  nombre?: string | null;
  precio?: number | string | null;
  cantidad?: number | string | null;
  /** % de IVA. Vacío o no numérico cuenta como 21. */
  iva?: number | string | null;
  /** % de descuento sobre la base. */
  descuento?: number | string | null;
  precio_incluye_iva?: boolean | null;
}

/** Entidad `Ticket`. */
export interface Ticket extends EntityBase {
  nombre: string | null;
  tipo: TicketType | (string & {}) | null;
  /** Nombre del proveedor (texto, no id). */
  proveedor: string | null;
  /** Día "2026-03-01"; al enviar, "" es null. */
  fecha: string | null;
  importe: number;
  integrante_id: string | null;
  integrante_nombre: string | null;
  carpeta: string | null;
  items: TicketLine[];
  fotos: string[];
  notas: string | null;
  pagado: boolean;
  fecha_pago: string | null;
}

export type SupplierCategory =
  | "supermercado" | "ferreteria" | "bodega" | "material_obra"
  | "imprenta" | "hosteleria" | "servicio" | "otro";

/** Entidad `Supplier` (catálogo de tiendas). */
export interface Supplier extends EntityBase {
  nombre: string;
  categoria?: SupplierCategory | null;
}

/** Entidad `SupplierDebt`. El nombre del proveedor sale del catálogo. */
export interface SupplierDebt extends EntityBase {
  proveedor_id: string;
  concepto: string | null;
  importe: number;
  pagado: boolean;
  fecha_vencimiento: string | null;
  notas: string | null;
  /** Día en que se pagó ("2026-12-03"). Se pone al marcarla pagada y se borra al desmarcarla. */
  fecha_pago?: string | null;
}

/** Lo que se lee de `PurchaseItem` (compras de la lista con foto de ticket). */
export interface PurchaseItemWithTicket extends EntityBase {
  nombre: string | null;
  precio?: number | null;
  cantidad?: number | null;
  tienda_sugerida?: string | null;
  fecha_comprado?: string | null;
  fotos_ticket?: string[] | null;
}

/** Línea en el formulario: todo texto mientras se escribe. */
export interface EditableLine {
  nombre: string;
  precio: string;
  cantidad: string;
  iva: string;
  descuento: string;
  precio_incluye_iva: boolean;
}

/** Estado del formulario de ticket. */
export interface TicketFormData {
  nombre: string;
  tipo: string;
  proveedor: string;
  fecha: string;
  importe: string;
  integrante_id: string;
  integrante_nombre: string;
  carpeta: string;
  items: EditableLine[];
  fotos: string[];
  notas: string;
  pagado: boolean;
  fecha_pago: string;
}

export type PaymentFilter = "todos" | "pagado" | "pendiente";

export interface TicketFilters {
  busqueda: string;
  carpeta: string | null;
  tipo: string;
  pago: PaymentFilter;
  proveedor: string;
  socio: string;
}
