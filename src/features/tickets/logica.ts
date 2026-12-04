// Cálculos puros de tickets, proveedores y deudas (sin React).

import { format } from "date-fns";
import { aNumero } from "@/shared/lib/formato";
import type { Tono } from "@/shared/ui";
import type {
  CategoriaProveedor, DeudaProveedor, FiltrosTickets, FormularioTicket, ItemCompraConTicket,
  LineaEditable, LineaTicket, TicketFactura, TipoTicket,
} from "./tipos";

export const TIPOS_TICKET: Record<TipoTicket, { etiqueta: string; tono: Tono }> = {
  ticket: { etiqueta: "Ticket", tono: "info" },
  factura: { etiqueta: "Factura", tono: "marca" },
  albaran: { etiqueta: "Albarán", tono: "aviso" },
  otro: { etiqueta: "Otro", tono: "neutro" },
};

export function infoTipo(tipo: string | null | undefined) {
  return TIPOS_TICKET[tipo as TipoTicket] ?? { etiqueta: tipo || TIPOS_TICKET.otro.etiqueta, tono: "neutro" as Tono };
}

export const CATEGORIAS_PROVEEDOR: readonly { valor: CategoriaProveedor; etiqueta: string }[] = [
  { valor: "supermercado", etiqueta: "Supermercado" },
  { valor: "ferreteria", etiqueta: "Ferretería" },
  { valor: "bodega", etiqueta: "Bodega" },
  { valor: "material_obra", etiqueta: "Material obra" },
  { valor: "imprenta", etiqueta: "Imprenta" },
  { valor: "hosteleria", etiqueta: "Hostelería" },
  { valor: "servicio", etiqueta: "Servicio" },
  { valor: "otro", etiqueta: "Otro" },
];

export const etiquetaCategoria = (c: string | null | undefined) =>
  CATEGORIAS_PROVEEDOR.find(x => x.valor === c)?.etiqueta ?? c ?? "";

/** Día de hoy en hora local, "2026-12-03". */
export const hoyISO = () => format(new Date(), "yyyy-MM-dd");

// ─── Líneas de ticket ────────────────────────────────────────────────────────
//
// OJO: no es calcLineaTicket de lib/finanzas. Aquí el descuento es un % sobre
// la base unitaria y el IVA vacío cuenta como 21 %, que es lo que la página de
// Tickets ha usado siempre para calcular el `importe` que guarda.

/** parseFloat que deja NaN (para distinguir "vacío" de 0). */
const leer = (v: unknown) => (typeof v === "number" ? v : parseFloat(String(v ?? "")));

export interface CalculoLinea {
  /** Base unitaria ya con descuento. */
  baseUnidad: number;
  ivaUnidad: number;
  totalUnidad: number;
  baseLinea: number;
  ivaLinea: number;
  totalLinea: number;
}

export function calcularLinea(linea: LineaTicket | LineaEditable): CalculoLinea {
  const cantidad = leer(linea.cantidad) || 1;
  const ivaLeido = leer(linea.iva);
  const iva = Number.isNaN(ivaLeido) ? 21 : ivaLeido;
  const descuento = leer(linea.descuento) || 0;
  const precio = leer(linea.precio) || 0;

  const base = linea.precio_incluye_iva ? precio / (1 + iva / 100) : precio;
  const baseUnidad = base * (1 - descuento / 100);
  const ivaUnidad = baseUnidad * (iva / 100);
  const totalUnidad = baseUnidad + ivaUnidad;
  return {
    baseUnidad, ivaUnidad, totalUnidad,
    baseLinea: baseUnidad * cantidad,
    ivaLinea: ivaUnidad * cantidad,
    totalLinea: totalUnidad * cantidad,
  };
}

export interface TotalesLineas { base: number; iva: number; total: number }

export function totalesLineas(lineas: readonly (LineaTicket | LineaEditable)[]): TotalesLineas {
  let base = 0, iva = 0;
  for (const l of lineas) {
    const c = calcularLinea(l);
    base += c.baseLinea;
    iva += c.ivaLinea;
  }
  return { base, iva, total: base + iva };
}

/** Importe que se enseña: el de las líneas si las hay; si no, el guardado. */
export function importeTicket(ticket: Pick<TicketFactura, "items" | "importe">): number {
  const items = ticket.items ?? [];
  return items.length > 0 ? totalesLineas(items).total : aNumero(ticket.importe);
}

/** "2u × 3,50 € (s/IVA) + 21% IVA · 10% dto" */
export function describirLinea(linea: LineaTicket, euros: (n: number) => string): string {
  const iva = leer(linea.iva);
  const dto = leer(linea.descuento);
  return `${leer(linea.cantidad) || 1}u × ${euros(aNumero(linea.precio))}`
    + (linea.precio_incluye_iva ? " (c/IVA)" : " (s/IVA)")
    + (iva > 0 ? ` + ${linea.iva}% IVA` : "")
    + (dto > 0 ? ` · ${linea.descuento}% dto` : "");
}

// ─── Formulario ──────────────────────────────────────────────────────────────

export const LINEA_VACIA: LineaEditable = {
  nombre: "", precio: "", cantidad: "1", iva: "21", descuento: "", precio_incluye_iva: false,
};

const texto = (v: unknown) => (v == null ? "" : String(v));

function aLineaEditable(l: LineaTicket): LineaEditable {
  return {
    nombre: texto(l.nombre),
    precio: texto(l.precio),
    cantidad: texto(l.cantidad),
    iva: texto(l.iva),
    descuento: leer(l.descuento) ? texto(l.descuento) : "",
    precio_incluye_iva: !!l.precio_incluye_iva,
  };
}

export function formularioDesde(ticket?: TicketFactura | null): FormularioTicket {
  return {
    nombre: texto(ticket?.nombre),
    tipo: ticket?.tipo || "ticket",
    proveedor: texto(ticket?.proveedor),
    fecha: texto(ticket?.fecha),
    importe: ticket ? texto(ticket.importe) : "",
    integrante_id: texto(ticket?.integrante_id),
    integrante_nombre: texto(ticket?.integrante_nombre),
    carpeta: texto(ticket?.carpeta),
    items: (ticket?.items ?? []).map(aLineaEditable),
    fotos: ticket?.fotos ?? [],
    notas: texto(ticket?.notas),
    pagado: !!ticket?.pagado,
    fecha_pago: texto(ticket?.fecha_pago),
  };
}

/** Normaliza una línea para guardarla (números de verdad). */
export function limpiarLinea(l: LineaEditable): Required<{ [K in keyof LineaTicket]: NonNullable<LineaTicket[K]> }> {
  const iva = leer(l.iva);
  return {
    nombre: l.nombre || "",
    precio: leer(l.precio) || 0,
    cantidad: leer(l.cantidad) || 1,
    iva: Number.isNaN(iva) ? 21 : iva,
    descuento: leer(l.descuento) || 0,
    precio_incluye_iva: !!l.precio_incluye_iva,
  };
}

/** Datos a enviar al crear o modificar un ticket. */
export function datosTicket(form: FormularioTicket) {
  const conLineas = form.items.length > 0;
  return {
    nombre: form.nombre,
    tipo: form.tipo,
    proveedor: form.proveedor,
    fecha: form.fecha,
    importe: conLineas ? totalesLineas(form.items).total : aNumero(form.importe),
    integrante_id: form.integrante_id,
    integrante_nombre: form.integrante_nombre,
    carpeta: form.carpeta,
    items: form.items.map(limpiarLinea),
    fotos: form.fotos,
    notas: form.notas,
    pagado: !!form.pagado,
    fecha_pago: form.pagado ? (form.fecha_pago || hoyISO()) : "",
  };
}

// ─── Listado ─────────────────────────────────────────────────────────────────

export const FILTROS_INICIALES: FiltrosTickets = {
  busqueda: "", carpeta: null, tipo: "todos", pago: "todos", proveedor: "todos", socio: "todos",
};

export const hayFiltrosExtra = (f: FiltrosTickets) =>
  f.tipo !== "todos" || f.pago !== "todos" || f.proveedor !== "todos" || f.socio !== "todos";

const contiene = (v: string | null | undefined, q: string) => !!v && v.toLowerCase().includes(q);

export function filtrarTickets(tickets: readonly TicketFactura[], f: FiltrosTickets): TicketFactura[] {
  const q = f.busqueda.toLowerCase();
  return tickets.filter(t => {
    if (q && !contiene(t.nombre, q) && !contiene(t.proveedor, q) && !contiene(t.integrante_nombre, q)) return false;
    if (f.carpeta && t.carpeta !== f.carpeta) return false;
    if (f.tipo !== "todos" && t.tipo !== f.tipo) return false;
    if (f.pago === "pagado" && !t.pagado) return false;
    if (f.pago === "pendiente" && t.pagado) return false;
    if (f.proveedor !== "todos" && t.proveedor !== f.proveedor) return false;
    if (f.socio !== "todos" && t.integrante_id !== f.socio) return false;
    return true;
  });
}

export function filtrarCompras(compras: readonly ItemCompraConTicket[], busqueda: string): ItemCompraConTicket[] {
  const q = busqueda.toLowerCase();
  return compras.filter(c =>
    Array.isArray(c.fotos_ticket) && c.fotos_ticket.length > 0
    && (!q || contiene(c.nombre, q) || contiene(c.tienda_sugerida, q)));
}

/** Suma de los `importe` guardados: total, pendiente y pagado. */
export function resumenTickets(tickets: readonly TicketFactura[]) {
  let total = 0, pendiente = 0, pagado = 0;
  for (const t of tickets) {
    const imp = aNumero(t.importe);
    total += imp;
    if (t.pagado) pagado += imp; else pendiente += imp;
  }
  return { total, pendiente, pagado };
}

/** Proveedores del catálogo más los escritos en tickets, sin repetir y ordenados. */
export function listaProveedores(catalogo: readonly { nombre: string }[], tickets: readonly TicketFactura[]): string[] {
  const nombres = new Set<string>(catalogo.map(p => p.nombre));
  for (const t of tickets) if (t.proveedor) nombres.add(t.proveedor);
  return [...nombres].sort();
}

export function contarPorCarpeta(tickets: readonly TicketFactura[]): Map<string, number> {
  const cuenta = new Map<string, number>();
  for (const t of tickets) if (t.carpeta) cuenta.set(t.carpeta, (cuenta.get(t.carpeta) ?? 0) + 1);
  return cuenta;
}

export const importeCompra = (c: ItemCompraConTicket) => (c.precio || 0) * (c.cantidad || 1);

// ─── Deudas ──────────────────────────────────────────────────────────────────

export function resumenDeudas(deudas: readonly DeudaProveedor[]) {
  const pendientes = deudas.filter(d => !d.pagado);
  const pagadas = deudas.filter(d => d.pagado);
  const suma = (l: readonly DeudaProveedor[]) => l.reduce((s, d) => s + aNumero(d.importe), 0);
  return {
    pendientes: pendientes.length, pagadas: pagadas.length,
    totalPendiente: suma(pendientes), totalPagado: suma(pagadas),
  };
}
