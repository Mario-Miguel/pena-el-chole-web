// Cálculos puros de la cerveza (sin React ni API).
//
// Las cervezas y lo pagado no se guardan como contadores: se calculan
// sumando los ConsumoCerveza y CervezaPago sin archivar de cada integrante.
// integrante_id = null en un consumo o pago significa "invitados".

import { toNumber } from "@/shared/lib/format";
import type { AppConfig } from "@/api/config";
import type {
  BeerArchiveEntry, BeerPayment, BeerConsumption, BeerAccount, BeerArchiveData,
  BeerBatch, PaymentMode, PendingItems, TypeStock,
} from "./types";

export const BEER_PRICE_KEY = "cerveza_precio";
export const DEFAULT_PRICE = 0.5;
export const ARCHIVE_PREFIX = "cerveza_archivo_";
export const GUESTS_ID = "invitados";
export const GUESTS_NAME = "Invitados";

/** Clave de la cuenta a la que pertenece un consumo o pago. */
export const accountKey = (integranteId: string | null | undefined): string => integranteId || GUESTS_ID;
/** Lo contrario: el integrante_id que hay que mandar al backend. */
export const memberIdFromKey = (clave: string): string | null => (clave === GUESTS_ID ? null : clave);

export const roundAmount = (n: number) => Math.round(n * 100) / 100;

type ConIntegrante = { integrante_id?: string | null };
type IntegranteMin = { id: string; nombre?: string | null; categoria?: string | null };

/**
 * Una cuenta por persona. Incluye a todos los integrantes que no son
 * "patitas", a cualquiera que tenga consumos o pagos, y siempre la cuenta de
 * invitados. `consumos` y `pagos` deben venir ya sin archivar.
 */
export function calculateAccounts(
  integrantes: readonly IntegranteMin[],
  consumos: ReadonlyArray<ConIntegrante & { cantidad?: unknown }>,
  pagos: ReadonlyArray<ConIntegrante & { importe?: unknown }>,
): BeerAccount[] {
  const cuentas = new Map<string, BeerAccount>();
  const asegurar = (clave: string): BeerAccount => {
    let cuenta = cuentas.get(clave);
    if (!cuenta) {
      const integrante = integrantes.find(i => i.id === clave);
      cuenta = {
        id: clave,
        integranteId: memberIdFromKey(clave),
        nombre: clave === GUESTS_ID ? GUESTS_NAME : (integrante?.nombre || "Integrante borrado"),
        categoria: integrante?.categoria || null,
        cervezas: 0,
        pagado: 0,
      };
      cuentas.set(clave, cuenta);
    }
    return cuenta;
  };

  integrantes.filter(i => i.categoria !== "patitas").forEach(i => asegurar(i.id));
  asegurar(GUESTS_ID);
  consumos.forEach(c => { asegurar(accountKey(c.integrante_id)).cervezas += toNumber(c.cantidad); });
  pagos.forEach(p => { asegurar(accountKey(p.integrante_id)).pagado += toNumber(p.importe); });

  return [...cuentas.values()].map(c => ({ ...c, pagado: roundAmount(c.pagado) }));
}

/** Suma de cervezas y pagos de una sola persona (consumos/pagos sin archivar). */
export function sumAccount(
  consumos: ReadonlyArray<{ cantidad?: unknown }>,
  pagos: ReadonlyArray<{ importe?: unknown }>,
): { cervezas: number; pagado: number } {
  return {
    cervezas: consumos.reduce((s, c) => s + toNumber(c.cantidad), 0),
    pagado: roundAmount(pagos.reduce((s, p) => s + toNumber(p.importe), 0)),
  };
}

/** Precio guardado en AppConfig (0,5 € si no hay). */
export function priceFromConfig(configs: ReadonlyArray<Pick<AppConfig, "valor">>): number {
  if (configs.length === 0) return DEFAULT_PRICE;
  const n = parseFloat(configs[0].valor);
  return Number.isFinite(n) ? n : DEFAULT_PRICE;
}

/** "+5,00€" / "−2,50€" */
export function formatAmount(importe: unknown): string {
  const n = toNumber(importe);
  return `${n < 0 ? "−" : "+"}${Math.abs(n).toFixed(2).replace(".", ",")}€`;
}

/** Lo que falta por pagar (nunca negativo). */
export const accountDebt = (c: Pick<BeerAccount, "cervezas" | "pagado">, precio: number) =>
  Math.max(0, c.cervezas * precio - c.pagado);

export const mostRecentBefore = (a: { created_date?: string }, b: { created_date?: string }) =>
  (b.created_date || "").localeCompare(a.created_date || "");

/** Unidades consumidas por tipo (para el inventario). */
export function consumptionByType(consumos: readonly BeerConsumption[]): Record<string, number> {
  const porTipo: Record<string, number> = {};
  for (const c of consumos) {
    if (!c.tipo) continue;
    porTipo[c.tipo] = (porTipo[c.tipo] || 0) + (c.cantidad || 1);
  }
  return porTipo;
}

/** Último tipo que ha tomado cada cuenta (el consumo más reciente). */
export function lastTypeByAccount(consumos: readonly BeerConsumption[]): Record<string, string> {
  const ultimo: Record<string, string> = {};
  for (const c of [...consumos].sort(mostRecentBefore)) {
    const clave = accountKey(c.integrante_id);
    if (c.tipo && !ultimo[clave]) ultimo[clave] = c.tipo;
  }
  return ultimo;
}

/** Consumo que se quita al pulsar −: el más reciente de ese tipo, o el más reciente. */
export function consumptionToRemove(consumos: readonly BeerConsumption[], clave: string, tipo: string | null): BeerConsumption | null {
  const mios = consumos.filter(c => accountKey(c.integrante_id) === clave).sort(mostRecentBefore);
  return (tipo && mios.find(c => c.tipo === tipo)) || mios[0] || null;
}

/** Tipos de cerveza distintos del inventario, en el orden de los lotes. */
export function batchTypes(lotes: readonly BeerBatch[]): string[] {
  return [...new Set(lotes.map(l => l.tipo).filter((t): t is string => !!t))];
}

/** Socios ordenados por cervezas (desc) y nombre. Sin invitados. */
export function sortRanking(cuentas: readonly BeerAccount[]): BeerAccount[] {
  return cuentas
    .filter(c => c.id !== GUESTS_ID)
    .sort((a, b) => b.cervezas - a.cervezas || a.nombre.localeCompare(b.nombre));
}

/** Medalla de una cuenta: puesto 1–3 (con empates) si tiene alguna cerveza. */
export function medal(ranking: readonly BeerAccount[], cuenta: BeerAccount): string | null {
  if (cuenta.cervezas === 0) return null;
  const posicion = ranking.filter(e => e.cervezas > cuenta.cervezas).length + 1;
  return ["🥇", "🥈", "🥉"][posicion - 1] ?? null;
}

// ── Pendientes (cervezas apuntadas sin guardar) ──

export const pendingTotal = (p: PendingItems) => Object.values(p).reduce((s, a) => s + a.length, 0);

export function addPending(p: PendingItems, clave: string, tipo: string | null): PendingItems {
  return { ...p, [clave]: [...(p[clave] || []), tipo] };
}
export function removePending(p: PendingItems, clave: string): PendingItems {
  const arr = p[clave] || [];
  return arr.length ? { ...p, [clave]: arr.slice(0, -1) } : p;
}
export function clearPending(p: PendingItems, clave: string): PendingItems {
  const siguiente = { ...p };
  delete siguiente[clave];
  return siguiente;
}
/** Cada cerveza pendiente es un consumo de 1 (tipo null si no hay inventario). */
export function pendingToConsumptions(p: PendingItems) {
  return Object.entries(p).flatMap(([clave, tipos]) =>
    tipos.map(tipo => ({ tipo: tipo || null, cantidad: 1, integrante_id: memberIdFromKey(clave) })),
  );
}

// ── Pagos ──

/**
 * Lo pagado es la suma de los pagos: cada operación es un pago nuevo, con
 * importe negativo si resta (así queda rastro de las correcciones).
 */
export function paymentDifference(modo: PaymentMode, valor: number, pagadoActual: number): number {
  let diferencia: number;
  if (modo === "sumar") diferencia = valor;
  else if (modo === "restar") diferencia = -Math.min(valor, pagadoActual);
  else diferencia = valor - pagadoActual;
  return roundAmount(diferencia);
}

export function defaultNote(modo: PaymentMode): string | undefined {
  return modo === "sumar" ? undefined : modo === "restar" ? "Descuento" : "Corrección manual";
}

/** Agrupa los pagos por cuenta, cada lista por fecha descendente. */
export function paymentsByAccount(pagos: readonly BeerPayment[]): Record<string, BeerPayment[]> {
  const mapa: Record<string, BeerPayment[]> = {};
  for (const p of pagos) (mapa[accountKey(p.integrante_id)] ||= []).push(p);
  const t = (p: BeerPayment) => new Date(p.fecha || 0).getTime();
  Object.values(mapa).forEach(lista => lista.sort((a, b) => t(b) - t(a)));
  return mapa;
}

/** Cuentas con algo consumido o pagado, de más a menos deuda. */
export function accountsWithActivity(cuentas: readonly BeerAccount[], precio: number): BeerAccount[] {
  return cuentas
    .filter(c => c.cervezas * precio > 0 || c.pagado > 0)
    .sort((a, b) => (b.cervezas * precio - b.pagado) - (a.cervezas * precio - a.pagado));
}

// ── Inventario ──

/** Stock por tipo: suma de lotes − consumo apuntado − ajustes manuales. */
export function calculateStockByType(lotes: readonly BeerBatch[], consumo: Record<string, number>): TypeStock[] {
  const tipos: Record<string, Omit<TypeStock, "restante" | "bajo" | "tipo">> = {};
  const vacio = () => ({ total: 0, consumido: 0, consumido_ajuste: 0, stock_minimo: 0 });
  for (const lote of lotes) {
    const clave = lote.tipo ?? "";
    const t = (tipos[clave] ||= vacio());
    t.total += toNumber(lote.cantidad);
    t.consumido_ajuste += toNumber(lote.consumido_ajuste);
    if (toNumber(lote.stock_minimo) > 0) t.stock_minimo = toNumber(lote.stock_minimo);
  }
  for (const [tipo, n] of Object.entries(consumo)) (tipos[tipo] ||= vacio()).consumido = n;

  return Object.keys(tipos).sort().map(tipo => {
    const s = tipos[tipo];
    const restante = s.total - s.consumido - s.consumido_ajuste;
    return { tipo, ...s, restante, bajo: s.stock_minimo > 0 && restante <= s.stock_minimo };
  });
}

// ── Archivo anual ──

export function readArchives(configs: readonly AppConfig[]): BeerArchiveEntry[] {
  return configs
    .filter(c => c.clave.startsWith(ARCHIVE_PREFIX))
    .sort((a, b) => b.created_date.localeCompare(a.created_date))
    .map(c => {
      let datos: BeerArchiveData;
      try { datos = JSON.parse(c.valor) as BeerArchiveData; } catch { datos = { resumen: c.valor }; }
      const anio = datos?.anio != null ? String(datos.anio) : c.clave.replace(ARCHIVE_PREFIX, "").split("_")[0];
      return { id: c.id, anio, datos: datos ?? {} };
    });
}

/** Resumen que se guarda en AppConfig al archivar el año. */
export function archiveSummary(anio: number, cuentas: readonly BeerAccount[], pagos: readonly BeerPayment[], precio: number): BeerArchiveData {
  const nombrePorClave = Object.fromEntries(cuentas.map(c => [c.id, c.nombre]));
  return {
    anio,
    total: cuentas.reduce((s, c) => s + c.cervezas, 0),
    precio,
    entradas: cuentas
      .filter(c => c.cervezas > 0 || c.pagado !== 0)
      .map(c => ({ nombre: c.nombre, integrante_id: c.integranteId, cervezas: c.cervezas, pagado: c.pagado })),
    pagos: pagos.map(p => ({
      nombre: nombrePorClave[accountKey(p.integrante_id)],
      integrante_id: p.integrante_id,
      importe: p.importe,
      fecha: p.fecha,
      notas: p.notas,
    })),
  };
}
