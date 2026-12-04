// Entidades de otras funcionalidades que Contabilidad y Tesorería leen (o, en
// el caso de Notificacion, crean). Se re-exportan las definiciones de cada
// funcionalidad (solo sus api.ts y tipos.ts), así comparten tipo y caché.

import type { EntidadBase } from "@/api/client";
import { definirEntidad } from "@/api/entidades";

export { Integrantes } from "@/features/integrantes/api";
export type { Integrante } from "@/features/integrantes/tipos";

export { ConsumosCerveza, LotesCerveza, PagosCerveza } from "@/features/cerveza/api";
export type { CervezaPago, ConsumoCerveza, LoteCerveza } from "@/features/cerveza/tipos";

export { Loterias, Talonarios as TalonariosLoteria } from "@/features/loteria/api";
export type { Loteria, TalonarioLoteria } from "@/features/loteria/tipos";

export { DeudasProveedor, Proveedores, Tickets as TicketsFactura } from "@/features/tickets/api";
export type { DeudaProveedor, Proveedor, TicketFactura } from "@/features/tickets/tipos";

// Solo las usa Finanzas (de momento sin funcionalidad propia migrada).

export interface ItemCompra extends EntidadBase {
  nombre: string;
  precio?: number | null;
  cantidad?: number | null;
  comprado?: boolean;
  fecha_comprado?: string | null;
  comprador_nombre?: string | null;
}

export interface Notificacion extends EntidadBase {
  titulo: string;
  mensaje: string;
  tipo: string;
  archivada: boolean;
}

export const ItemsCompra = definirEntidad<ItemCompra>("ItemCompra");
export const Notificaciones = definirEntidad<Notificacion>("Notificacion");
