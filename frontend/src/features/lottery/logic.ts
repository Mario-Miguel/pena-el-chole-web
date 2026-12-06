// Cálculos puros de la lotería (sin React). src/lib/lottery.js re-exporta
// claveTitular y nombresExternos para el código antiguo.

import type { EntityChanges, NewEntity } from "@/api/client";
import { toNumber } from "@/shared/lib/format";
import type { ProgressTone } from "@/shared/ui";
import type {
  HolderGroup, Lottery, SlipNumber, GroupOrder, TicketBook,
} from "./types";
import type { Member } from "@/features/members/types";

type TalonarioMin = Pick<TicketBook, "externo" | "integrante_id" | "integrante_nombre">;

/**
 * Clave del titular de un talonario, para agruparlos por persona.
 * Los de un socio se agrupan por integrante_id; los externos (comercios, etc.)
 * no tienen integrante, así que se agrupan por su nombre.
 */
export function holderKey(talonario: TalonarioMin): string {
  if (talonario.externo) {
    return `externo:${(talonario.integrante_nombre || "").trim().toLowerCase()}`;
  }
  return talonario.integrante_id || `sin-integrante:${talonario.integrante_nombre || ""}`;
}

/** Nombres de los externos que ya tienen talonarios (para sugerirlos al asignar). */
export function externalNames(talonarios: readonly TalonarioMin[] | null | undefined): string[] {
  const nombres = new Set<string>();
  (talonarios || []).forEach(t => {
    if (t.externo && t.integrante_nombre) nombres.add(t.integrante_nombre.trim());
  });
  return [...nombres].sort((a, b) => a.localeCompare(b, "es"));
}

// ─── Números y cantidades ──────────────────────────────────────────────────

/** Número de papeleta (el backend lo manda como texto) a número. */
export const slipNumber = (v: SlipNumber | null | undefined) => toNumber(v);

/** "7" → "007" (como se muestran los números de talonario). */
export const zeroPadded = (v: SlipNumber | null | undefined) => String(v ?? "").padStart(3, "0");

/** Precio por papeleta; 0 o vacío cuenta como 1 € (como siempre ha hecho la app). */
export const slipPrice = (l: Pick<Lottery, "precio_participacion"> | null | undefined) =>
  l?.precio_participacion || 1;

/** Lo que gana la peña por papeleta: precio − parte que se juega. */
export const profitPerSlip = (l: Pick<Lottery, "precio_participacion" | "precio_carroza"> | null | undefined) =>
  slipPrice(l) - (l?.precio_carroza || 0);

type CampoCantidad = "cantidad_asignada" | "cantidad_vendida" | "cantidad_devuelta";
export const sum = (tals: readonly TicketBook[], campo: CampoCantidad) =>
  tals.reduce((s, t) => s + (t[campo] || 0), 0);

/** Papeletas sin vender ni devolver. */
export const ticketBookPending = (t: TicketBook) =>
  Math.max(0, (t.cantidad_asignada || 0) - (t.cantidad_vendida || 0) - (t.cantidad_devuelta || 0));

/** Primer número sin usar después del último talonario. */
export function nextFreeNumber(tals: readonly TicketBook[]): number {
  if (tals.length === 0) return 1;
  return Math.max(...tals.map(t => slipNumber(t.numeros_fin))) + 1;
}

export const ticketBooksOf = (tals: readonly TicketBook[], loteriaId: string) =>
  tals.filter(t => t.loteria_id === loteriaId);

export const percentage = (parte: number, total: number) => (total > 0 ? Math.round((parte / total) * 100) : 0);

/** true si la fecha límite ya ha pasado. */
export function isExpired(l: Pick<Lottery, "fecha_limite"> | null | undefined, ahora = new Date()): boolean {
  return !!l?.fecha_limite && new Date(l.fecha_limite) < ahora;
}

// ─── Años y filtros ────────────────────────────────────────────────────────

/** Año de la campaña: el de la fecha límite o, si no hay, el de creación. */
export function lotteryYear(l: Lottery): number | null {
  const f = l.fecha_limite || l.created_date;
  if (!f) return null;
  const anio = new Date(f).getFullYear();
  return Number.isFinite(anio) ? anio : null;
}

export function lotteryYears(loterias: readonly Lottery[]): number[] {
  const anios = new Set<number>();
  loterias.forEach(l => { const a = lotteryYear(l); if (a) anios.add(a); });
  return [...anios].sort((a, b) => b - a);
}

export const filterByYear = (loterias: readonly Lottery[], anio: number | null) =>
  anio ? loterias.filter(l => lotteryYear(l) === anio) : [...loterias];

export type StatusFilter = "todas" | "activa" | "cerrada";

/**
 * Loterías de la pestaña Gestión según estado y búsqueda (nombre de la
 * campaña o de algún titular). Con búsqueda, en cada lotería quedan solo los
 * talonarios cuyo titular coincide.
 */
export function filterManagement(
  loterias: readonly Lottery[], talonarios: readonly TicketBook[], estado: StatusFilter, busqueda: string,
): Array<{ loteria: Lottery; talonarios: TicketBook[] }> {
  const q = busqueda.trim().toLowerCase();
  const coincide = (t: TicketBook) => !!t.integrante_nombre?.toLowerCase().includes(q);
  return loterias
    .filter(l => estado === "todas" || l.estado === estado)
    .filter(l => !q || l.nombre.toLowerCase().includes(q) || ticketBooksOf(talonarios, l.id).some(coincide))
    .map(l => ({
      loteria: l,
      talonarios: ticketBooksOf(talonarios, l.id).filter(t => !q || coincide(t)),
    }));
}

// ─── Grupos por titular ───────────────────────────────────────────────────

export function groupByHolder(tals: readonly TicketBook[]): HolderGroup[] {
  const grupos = new Map<string, HolderGroup>();
  tals.forEach(t => {
    const clave = holderKey(t);
    let g = grupos.get(clave);
    if (!g) { g = { clave, nombre: t.integrante_nombre || "", talonarios: [] }; grupos.set(clave, g); }
    g.talonarios.push(t);
  });
  return [...grupos.values()];
}

const pendientesSinDevueltas = (tals: readonly TicketBook[]) =>
  tals.reduce((s, t) => s + Math.max(0, (t.cantidad_asignada || 0) - (t.cantidad_vendida || 0)), 0);

export function sortGroups(grupos: readonly HolderGroup[], orden: GroupOrder): HolderGroup[] {
  return [...grupos].sort((a, b) => {
    if (orden === "vendidas") return sum(b.talonarios, "cantidad_vendida") - sum(a.talonarios, "cantidad_vendida");
    if (orden === "talonarios") return b.talonarios.length - a.talonarios.length;
    if (orden === "pendientes") return pendientesSinDevueltas(b.talonarios) - pendientesSinDevueltas(a.talonarios);
    return a.nombre.localeCompare(b.nombre, "es");
  });
}

export function groupSummary(tals: readonly TicketBook[], precio: number) {
  const asignado = sum(tals, "cantidad_asignada");
  const vendido = sum(tals, "cantidad_vendida");
  const devuelto = sum(tals, "cantidad_devuelta");
  return {
    asignado, vendido, devuelto,
    pendientes: Math.max(0, asignado - vendido - devuelto),
    recaudado: vendido * precio,
    todoEntregado: tals.every(t => t.entregado),
    pct: percentage(vendido, asignado),
  };
}

// ─── Asignar talonarios ────────────────────────────────────────────────────

export interface AutoExternal {
  nombre: string;
  contacto: string;
  /** Talonarios que se le asignan. */
  n: number;
}

export type NewTicketBook = NewEntity<TicketBook>;

/**
 * Talonarios del modo automático: primero los socios (en el orden de la
 * lista) y después los externos, con números consecutivos desde `inicio`.
 */
export function planAutomatic(args: {
  loteriaId: string;
  papeletasPorTalonario: number;
  inicio: number;
  socios: ReadonlyArray<{ integrante: Member; n: number }>;
  externos: readonly AutoExternal[];
}): NewTicketBook[] {
  const { loteriaId, papeletasPorTalonario: ppp, socios, externos } = args;
  let inicio = args.inicio;
  const filas: NewTicketBook[] = [];
  const bloque = (titular: Partial<NewTicketBook>, n: number) => {
    for (let i = 0; i < n; i++) {
      const fin = inicio + ppp - 1;
      filas.push({
        loteria_id: loteriaId, ...titular,
        numeros_inicio: inicio, numeros_fin: fin,
        cantidad_asignada: ppp, cantidad_vendida: 0,
      });
      inicio = fin + 1;
    }
  };
  socios.forEach(({ integrante, n }) => bloque({ integrante_id: integrante.id, integrante_nombre: integrante.nombre || "" }, n));
  externos.filter(e => e.n > 0).forEach(e => bloque({ externo: true, integrante_nombre: e.nombre, contacto: e.contacto }, e.n));
  return filas;
}

/** Papeletas de un rango manual (0 si no es válido). */
export function rangeCount(inicio: string, fin: string): number {
  if (!inicio || !fin) return 0;
  return Math.max(0, parseInt(fin) - parseInt(inicio) + 1);
}

/** Otro talonario para el mismo titular que `modelo`, a continuación del último. */
export function nextTicketBookOfHolder(modelo: TicketBook, talLoteria: readonly TicketBook[]): NewTicketBook {
  const delTitular = talLoteria.filter(t => holderKey(t) === holderKey(modelo));
  const ppp = delTitular.length > 0 ? (delTitular[0].cantidad_asignada || 20) : 20;
  const inicio = nextFreeNumber(talLoteria);
  const titular = modelo.externo
    ? { externo: true, integrante_nombre: modelo.integrante_nombre, contacto: modelo.contacto || "" }
    : { integrante_id: modelo.integrante_id, integrante_nombre: modelo.integrante_nombre };
  return {
    loteria_id: modelo.loteria_id, ...titular,
    numeros_inicio: inicio, numeros_fin: inicio + ppp - 1,
    cantidad_asignada: ppp, cantidad_vendida: 0,
  };
}

/** Talonario con los números más altos del titular de `modelo` (el que se quita con "−"). */
export function lastTicketBookOfHolder(modelo: TicketBook, talLoteria: readonly TicketBook[]) {
  return talLoteria
    .filter(t => holderKey(t) === holderKey(modelo))
    .sort((a, b) => slipNumber(b.numeros_fin) - slipNumber(a.numeros_fin))[0] ?? null;
}

/**
 * Cambia el rango de un talonario y corre los siguientes (los que empiezan en
 * `ini` o después) para que queden consecutivos y conserven su tamaño.
 * Devuelve null si el rango no es válido.
 */
export function renumber(
  talonario: TicketBook, ini: number, fin: number, talLoteria: readonly TicketBook[],
): Array<{ id: string; cambios: EntityChanges<TicketBook> }> | null {
  if (!Number.isFinite(ini) || !Number.isFinite(fin) || ini > fin) return null;
  const cambios: Array<{ id: string; cambios: EntityChanges<TicketBook> }> = [
    { id: talonario.id, cambios: { numeros_inicio: ini, numeros_fin: fin, cantidad_asignada: fin - ini + 1 } },
  ];
  const siguientes = talLoteria
    .filter(t => t.id !== talonario.id && slipNumber(t.numeros_inicio) >= ini)
    .sort((a, b) => slipNumber(a.numeros_inicio) - slipNumber(b.numeros_inicio));
  let inicio = fin + 1;
  for (const t of siguientes) {
    const tam = slipNumber(t.numeros_fin) - slipNumber(t.numeros_inicio);
    cambios.push({ id: t.id, cambios: { numeros_inicio: inicio, numeros_fin: inicio + tam, cantidad_asignada: tam + 1 } });
    inicio += tam + 1;
  }
  return cambios;
}

/** true si al pasar a `nuevas` vendidas el talonario se completa (para avisar). */
export const isCompleted = (t: TicketBook, nuevas: number) => {
  const asignadas = t.cantidad_asignada || 0;
  return asignadas > 0 && (t.cantidad_vendida || 0) < asignadas && nuevas >= asignadas;
};

// ─── Resúmenes de la pestaña Gestión ───────────────────────────────────────

export function lotterySummary(l: Lottery, tals: readonly TicketBook[]) {
  const propios = ticketBooksOf(tals, l.id);
  const asignadas = sum(propios, "cantidad_asignada");
  const vendidas = sum(propios, "cantidad_vendida");
  const devueltas = sum(propios, "cantidad_devuelta");
  return {
    id: l.id, nombre: l.nombre, estado: l.estado,
    asignadas, vendidas, devueltas,
    pendientes: Math.max(0, asignadas - vendidas - devueltas),
    recaudado: vendidas * slipPrice(l),
    entregados: propios.filter(t => t.entregado).length,
    total: propios.length,
  };
}

export function availability(loterias: readonly Lottery[], tals: readonly TicketBook[]) {
  return loterias
    .filter(l => (l.total_papeletas || 0) > 0)
    .map(l => {
      const asignadas = sum(ticketBooksOf(tals, l.id), "cantidad_asignada");
      return {
        loteria: l, asignadas,
        disponibles: l.total_papeletas - asignadas,
        pct: percentage(asignadas, l.total_papeletas),
        sobrepasado: asignadas > l.total_papeletas,
      };
    });
}

/** Ventas de las campañas activas, en total y por socio (por su primer nombre). */
export function activeProgress(loterias: readonly Lottery[], tals: readonly TicketBook[]) {
  const activas = new Set(loterias.filter(l => l.estado === "activa").map(l => l.id));
  const propios = tals.filter(t => activas.has(t.loteria_id));
  const asignadas = sum(propios, "cantidad_asignada");
  const vendidas = sum(propios, "cantidad_vendida");
  const porSocio = new Map<string, { nombre: string; Vendidas: number; Pendientes: number }>();
  propios.forEach(t => {
    const nombre = t.integrante_nombre?.split(" ")[0] || "?";
    const s = porSocio.get(nombre) ?? { nombre, Vendidas: 0, Pendientes: 0 };
    s.Vendidas += t.cantidad_vendida || 0;
    s.Pendientes += Math.max(0, (t.cantidad_asignada || 0) - (t.cantidad_vendida || 0));
    porSocio.set(nombre, s);
  });
  return {
    asignadas, vendidas,
    pendientes: Math.max(0, asignadas - vendidas),
    pct: percentage(vendidas, asignadas),
    porSocio: [...porSocio.values()],
  };
}

// ─── Herramientas ──────────────────────────────────────────────────────────

export interface HolderSummary {
  clave: string;
  nombre: string;
  talonarios: TicketBook[];
  totalAsignado: number;
  totalVendido: number;
  totalDevuelto: number;
  /** Nº de talonarios entregados. */
  totalEntregado: number;
}

export const holderPending = (s: HolderSummary) => s.totalAsignado - s.totalVendido - s.totalDevuelto;

/** Titulares de los talonarios, del que menos ha vendido (en %) al que más. */
export function holdersSummary(tals: readonly TicketBook[]): HolderSummary[] {
  return groupByHolder(tals)
    .map(g => ({
      clave: g.clave,
      nombre: g.talonarios[0].integrante_nombre || "",
      talonarios: g.talonarios,
      totalAsignado: sum(g.talonarios, "cantidad_asignada"),
      totalVendido: sum(g.talonarios, "cantidad_vendida"),
      totalDevuelto: sum(g.talonarios, "cantidad_devuelta"),
      totalEntregado: g.talonarios.filter(t => t.entregado).length,
    }))
    .sort((a, b) => {
      const pa = a.totalAsignado > 0 ? a.totalVendido / a.totalAsignado : 0;
      const pb = b.totalAsignado > 0 ? b.totalVendido / b.totalAsignado : 0;
      return pa - pb;
    });
}

/** Han vendido todo pero les queda algún talonario sin entregar. */
export const readyToDeliver = (titulares: readonly HolderSummary[]) =>
  titulares.filter(s => s.totalVendido >= s.totalAsignado && s.totalEntregado < s.talonarios.length);

/** Recaudación de las campañas activas: si se vendiera todo vs lo vendido. */
export function activeRevenue(loterias: readonly Lottery[], tals: readonly TicketBook[]) {
  const activas = new Map(loterias.filter(l => l.estado === "activa").map(l => [l.id, l]));
  let esperada = 0, real = 0;
  tals.forEach(t => {
    const l = activas.get(t.loteria_id);
    if (!l) return;
    esperada += (t.cantidad_asignada || 0) * slipPrice(l);
    real += (t.cantidad_vendida || 0) * slipPrice(l);
  });
  return { esperada, real };
}

/** Dinero que tiene que entregar un titular (vendidas × precio de su lotería). */
export function holderAmount(s: HolderSummary, loterias: readonly Lottery[]): number {
  return s.talonarios.reduce((acc, t) =>
    acc + (t.cantidad_vendida || 0) * slipPrice(loterias.find(l => l.id === t.loteria_id)), 0);
}

/** Tono de una barra de ocupación: rojo si se pasa, ámbar desde el 90 %. */
export const occupancyTone = (pct: number, sobrepasado: boolean): ProgressTone =>
  sobrepasado ? "danger" : pct >= 90 ? "warning" : "brand";

/**
 * Copia de un talonario para el historial de entregas (EntregaTalonario).
 * `loteria` puede faltar si ya no está en la lista: se usa el id del talonario.
 */
export function deliveryRecord(t: TicketBook, loteria: Pick<Lottery, "id" | "nombre"> | undefined, ahora = new Date()) {
  return {
    loteria_id: loteria?.id || t.loteria_id,
    loteria_nombre: loteria?.nombre || "",
    talonario_id: t.id,
    integrante_id: t.integrante_id,
    integrante_nombre: t.integrante_nombre,
    numeros_inicio: t.numeros_inicio,
    numeros_fin: t.numeros_fin,
    cantidad_vendida: t.cantidad_vendida || 0,
    cantidad_asignada: t.cantidad_asignada || 0,
    fecha_entrega: ahora.toISOString(),
  };
}
