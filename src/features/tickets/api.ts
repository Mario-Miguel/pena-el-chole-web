// Entidades de tickets y proveedores, y subida de fotos.

import { api } from "@/api/client";
import { definirEntidad } from "@/api/entidades";
import { comprimirImagen } from "./imagen";
import type {
  DeudaProveedor, ItemCompraConTicket, Proveedor, TicketFactura,
} from "./tipos";

export const Tickets = definirEntidad<TicketFactura>("TicketFactura");
export const Proveedores = definirEntidad<Proveedor>("Proveedor");
export const DeudasProveedor = definirEntidad<DeudaProveedor>("DeudaProveedor");
/** Sin endpoint todavía: el cliente devuelve [] al listar. */
export const ItemsCompra = definirEntidad<ItemCompraConTicket>("ItemCompra");

/** Sube las fotos (reducidas para que el móvil tarde poco) y devuelve sus URLs en orden. */
export async function subirFotos(archivos: File[]): Promise<string[]> {
  return Promise.all(archivos.map(async archivo => {
    const { file_url } = await api.uploadFile({ file: await comprimirImagen(archivo) });
    return file_url;
  }));
}
