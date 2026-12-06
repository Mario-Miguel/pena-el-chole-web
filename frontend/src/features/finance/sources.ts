// Entidades de otras funcionalidades que Contabilidad y Tesorería leen (o, en
// el caso de Notificacion, crean). Se re-exportan las definiciones de cada
// funcionalidad (solo sus api.ts y tipos.ts), así comparten tipo y caché.

import type { EntityBase } from "@/api/client";
import { defineEntity } from "@/api/entities";

export { Members } from "@/features/members/api";
export type { Member } from "@/features/members/types";

export { BeerConsumptions, BeerBatches, BeerPayments } from "@/features/beer/api";
export type { BeerPayment, BeerConsumption, BeerBatch } from "@/features/beer/types";

export { Lotteries, TicketBooks as LotteryTicketBooks } from "@/features/lottery/api";
export type { Lottery, TicketBook } from "@/features/lottery/types";

export { SupplierDebts, Suppliers, Tickets as Tickets } from "@/features/tickets/api";
export type { SupplierDebt, Supplier, Ticket } from "@/features/tickets/types";

// Solo las usa Finanzas (de momento sin funcionalidad propia migrada).

export interface PurchaseItem extends EntityBase {
  nombre: string;
  precio?: number | null;
  cantidad?: number | null;
  comprado?: boolean;
  fecha_comprado?: string | null;
  comprador_nombre?: string | null;
}

export interface AppNotification extends EntityBase {
  titulo: string;
  mensaje: string;
  tipo: string;
  archivada: boolean;
}

export const PurchaseItems = defineEntity<PurchaseItem>("ItemCompra");
export const Notifications = defineEntity<AppNotification>("Notificacion");
