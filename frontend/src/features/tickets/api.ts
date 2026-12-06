// Entidades de tickets y proveedores, y subida de fotos.

import { api } from "@/api/client";
import { defineEntity } from "@/api/entities";
import { compressImage } from "./image";
import type {
  SupplierDebt, PurchaseItemWithTicket, Supplier, Ticket,
} from "./types";

export const Tickets = defineEntity<Ticket>("TicketFactura");
export const Suppliers = defineEntity<Supplier>("Proveedor");
export const SupplierDebts = defineEntity<SupplierDebt>("DeudaProveedor");
/** Sin endpoint todavía: el cliente devuelve [] al listar. */
export const PurchaseItems = defineEntity<PurchaseItemWithTicket>("ItemCompra");

/** Sube las fotos (reducidas para que el móvil tarde poco) y devuelve sus URLs en orden. */
export async function uploadPhotos(archivos: File[]): Promise<string[]> {
  return Promise.all(archivos.map(async archivo => {
    const { file_url } = await api.uploadFile({ file: await compressImage(archivo) });
    return file_url;
  }));
}
