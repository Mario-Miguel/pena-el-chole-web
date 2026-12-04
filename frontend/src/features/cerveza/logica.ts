// Cálculos puros de la cerveza (sin React ni API).
//
// Las cervezas y lo pagado no se guardan como contadores: se calculan
// sumando los ConsumoCerveza y CervezaPago sin archivar de cada integrante.
// integrante_id = null en un consumo o pago significa "invitados".

import { aNumero } from "@/shared/lib/formato";
import type { AppConfig } from "@/api/configuracion";
import type {
  ArchivoCerveza, CervezaPago, ConsumoCerveza, CuentaCerveza, DatosArchivoCerveza,
  LoteCerveza, ModoPago, Pendientes, StockTipo,
} from "./tipos";

export const PRECIO_CERVEZA_KEY = "cerveza_precio";
export const PRECIO_POR_DEFECTO = 0.5;
export const PREFIJO_ARCHIVO = "cerveza_archivo_";
export const INVITADOS_ID = "invitados";
export const NOMBRE_INVITADOS = "Invitados";

/** Clave de la cuenta a la que pertenece un consumo o pago. */
export const claveCuenta = (integranteId: string | null | undefined): string => integranteId || INVITADOS_ID;
/** Lo contrario: el integrante_id que hay que mandar al backend. */
export const integranteIdDeClave = (clave: string): string | null => (clave === INVITADOS_ID ? null : clave);

export const redondear = (n: number) => Math.round(n * 100) / 100;

type ConIntegrante = { integrante_id?: string | null };
type IntegranteMin = { id: string; nombre?: string | null; categoria?: string | null };

/**
 * Una cuenta por persona. Incluye a todos los integrantes que no son
 * "patitas", a cualquiera que tenga consumos o pagos, y siempre la cuenta de
 * invitados. `consumos` y `pagos` deben venir ya sin archivar.
 */
export function calcularCuentas(
  integrantes: readonly IntegranteMin[],
  consumos: ReadonlyArray<ConIntegrante & { cantidad?: unknown }>,
  pagos: ReadonlyArray<ConIntegrante & { importe?: unknown }>,
): CuentaCerveza[] {
  const cuentas = new Map<string, CuentaCerveza>();
  const asegurar = (clave: string): CuentaCerveza => {
    let cuenta = cuentas.get(clave);
    if (!cuenta) {
      const integrante = integrantes.find(i => i.id === clave);
      cuenta = {
        id: clave,
        integranteId: integranteIdDeClave(clave),
        nombre: clave === INVITADOS_ID ? NOMBRE_INVITADOS : (integrante?.nombre || "Integrante borrado"),
        categoria: integrante?.categoria || null,
        cervezas: 0,
        pagado: 0,
      };
      cuentas.set(clave, cuenta);
    }
    return cuenta;
  };

  integrantes.filter(i => i.categoria !== "patitas").forEach(i => asegurar(i.id));
  asegurar(INVITADOS_ID);
  consumos.forEach(c => { asegurar(claveCuenta(c.integrante_id)).cervezas += aNumero(c.cantidad); });
  pagos.forEach(p => { asegurar(claveCuenta(p.integrante_id)).pagado += aNumero(p.importe); });

  return [...cuentas.values()].map(c => ({ ...c, pagado: redondear(c.pagado) }));
}

/** Suma de cervezas y pagos de una sola persona (consumos/pagos sin archivar). */
export function sumarCuenta(
  consumos: ReadonlyArray<{ cantidad?: unknown }>,
  pagos: ReadonlyArray<{ importe?: unknown }>,
): { cervezas: number; pagado: number } {
  return {
    cervezas: consumos.reduce((s, c) => s + aNumero(c.cantidad), 0),
    pagado: redondear(pagos.reduce((s, p) => s + aNumero(p.importe), 0)),
  };
}

/** Precio guardado en AppConfig (0,5 € si no hay). */
export function precioDeConfig(configs: ReadonlyArray<Pick<AppConfig, "valor">>): number {
  if (configs.length === 0) return PRECIO_POR_DEFECTO;
  const n = parseFloat(configs[0].valor);
  return Number.isFinite(n) ? n : PRECIO_POR_DEFECTO;
}

/** "+5,00€" / "−2,50€" */
export function formatoImporte(importe: unknown): string {
  const n = aNumero(importe);
  return `${n < 0 ? "−" : "+"}${Math.abs(n).toFixed(2).replace(".", ",")}€`;
}

/** Lo que falta por pagar (nunca negativo). */
export const deudaCuenta = (c: Pick<CuentaCerveza, "cervezas" | "pagado">, precio: number) =>
  Math.max(0, c.cervezas * precio - c.pagado);

export const masRecienteAntes = (a: { created_date?: string }, b: { created_date?: string }) =>
  (b.created_date || "").localeCompare(a.created_date || "");

/** Unidades consumidas por tipo (para el inventario). */
export function consumoPorTipo(consumos: readonly ConsumoCerveza[]): Record<string, number> {
  const porTipo: Record<string, number> = {};
  for (const c of consumos) {
    if (!c.tipo) continue;
    porTipo[c.tipo] = (porTipo[c.tipo] || 0) + (c.cantidad || 1);
  }
  return porTipo;
}

/** Último tipo que ha tomado cada cuenta (el consumo más reciente). */
export function ultimoTipoPorCuenta(consumos: readonly ConsumoCerveza[]): Record<string, string> {
  const ultimo: Record<string, string> = {};
  for (const c of [...consumos].sort(masRecienteAntes)) {
    const clave = claveCuenta(c.integrante_id);
    if (c.tipo && !ultimo[clave]) ultimo[clave] = c.tipo;
  }
  return ultimo;
}

/** Consumo que se quita al pulsar −: el más reciente de ese tipo, o el más reciente. */
export function consumoAQuitar(consumos: readonly ConsumoCerveza[], clave: string, tipo: string | null): ConsumoCerveza | null {
  const mios = consumos.filter(c => claveCuenta(c.integrante_id) === clave).sort(masRecienteAntes);
  return (tipo && mios.find(c => c.tipo === tipo)) || mios[0] || null;
}

/** Tipos de cerveza distintos del inventario, en el orden de los lotes. */
export function tiposDeLotes(lotes: readonly LoteCerveza[]): string[] {
  return [...new Set(lotes.map(l => l.tipo).filter((t): t is string => !!t))];
}

/** Socios ordenados por cervezas (desc) y nombre. Sin invitados. */
export function ordenarRanking(cuentas: readonly CuentaCerveza[]): CuentaCerveza[] {
  return cuentas
    .filter(c => c.id !== INVITADOS_ID)
    .sort((a, b) => b.cervezas - a.cervezas || a.nombre.localeCompare(b.nombre));
}

/** Medalla de una cuenta: puesto 1–3 (con empates) si tiene alguna cerveza. */
export function medalla(ranking: readonly CuentaCerveza[], cuenta: CuentaCerveza): string | null {
  if (cuenta.cervezas === 0) return null;
  const posicion = ranking.filter(e => e.cervezas > cuenta.cervezas).length + 1;
  return ["🥇", "🥈", "🥉"][posicion - 1] ?? null;
}

// ── Pendientes (cervezas apuntadas sin guardar) ──

export const totalPendientes = (p: Pendientes) => Object.values(p).reduce((s, a) => s + a.length, 0);

export function anadirPendiente(p: Pendientes, clave: string, tipo: string | null): Pendientes {
  return { ...p, [clave]: [...(p[clave] || []), tipo] };
}
export function quitarPendiente(p: Pendientes, clave: string): Pendientes {
  const arr = p[clave] || [];
  return arr.length ? { ...p, [clave]: arr.slice(0, -1) } : p;
}
export function limpiarPendientes(p: Pendientes, clave: string): Pendientes {
  const siguiente = { ...p };
  delete siguiente[clave];
  return siguiente;
}
/** Cada cerveza pendiente es un consumo de 1 (tipo null si no hay inventario). */
export function pendientesAConsumos(p: Pendientes) {
  return Object.entries(p).flatMap(([clave, tipos]) =>
    tipos.map(tipo => ({ tipo: tipo || null, cantidad: 1, integrante_id: integranteIdDeClave(clave) })),
  );
}

// ── Pagos ──

/**
 * Lo pagado es la suma de los pagos: cada operación es un pago nuevo, con
 * importe negativo si resta (así queda rastro de las correcciones).
 */
export function diferenciaPago(modo: ModoPago, valor: number, pagadoActual: number): number {
  let diferencia: number;
  if (modo === "sumar") diferencia = valor;
  else if (modo === "restar") diferencia = -Math.min(valor, pagadoActual);
  else diferencia = valor - pagadoActual;
  return redondear(diferencia);
}

export function notaPorDefecto(modo: ModoPago): string | undefined {
  return modo === "sumar" ? undefined : modo === "restar" ? "Descuento" : "Corrección manual";
}

/** Agrupa los pagos por cuenta, cada lista por fecha descendente. */
export function pagosPorCuenta(pagos: readonly CervezaPago[]): Record<string, CervezaPago[]> {
  const mapa: Record<string, CervezaPago[]> = {};
  for (const p of pagos) (mapa[claveCuenta(p.integrante_id)] ||= []).push(p);
  const t = (p: CervezaPago) => new Date(p.fecha || 0).getTime();
  Object.values(mapa).forEach(lista => lista.sort((a, b) => t(b) - t(a)));
  return mapa;
}

/** Cuentas con algo consumido o pagado, de más a menos deuda. */
export function cuentasConMovimiento(cuentas: readonly CuentaCerveza[], precio: number): CuentaCerveza[] {
  return cuentas
    .filter(c => c.cervezas * precio > 0 || c.pagado > 0)
    .sort((a, b) => (b.cervezas * precio - b.pagado) - (a.cervezas * precio - a.pagado));
}

// ── Inventario ──

/** Stock por tipo: suma de lotes − consumo apuntado − ajustes manuales. */
export function calcularStockPorTipo(lotes: readonly LoteCerveza[], consumo: Record<string, number>): StockTipo[] {
  const tipos: Record<string, Omit<StockTipo, "restante" | "bajo" | "tipo">> = {};
  const vacio = () => ({ total: 0, consumido: 0, consumido_ajuste: 0, stock_minimo: 0 });
  for (const lote of lotes) {
    const clave = lote.tipo ?? "";
    const t = (tipos[clave] ||= vacio());
    t.total += aNumero(lote.cantidad);
    t.consumido_ajuste += aNumero(lote.consumido_ajuste);
    if (aNumero(lote.stock_minimo) > 0) t.stock_minimo = aNumero(lote.stock_minimo);
  }
  for (const [tipo, n] of Object.entries(consumo)) (tipos[tipo] ||= vacio()).consumido = n;

  return Object.keys(tipos).sort().map(tipo => {
    const s = tipos[tipo];
    const restante = s.total - s.consumido - s.consumido_ajuste;
    return { tipo, ...s, restante, bajo: s.stock_minimo > 0 && restante <= s.stock_minimo };
  });
}

// ── Archivo anual ──

export function leerArchivos(configs: readonly AppConfig[]): ArchivoCerveza[] {
  return configs
    .filter(c => c.clave.startsWith(PREFIJO_ARCHIVO))
    .sort((a, b) => b.created_date.localeCompare(a.created_date))
    .map(c => {
      let datos: DatosArchivoCerveza;
      try { datos = JSON.parse(c.valor) as DatosArchivoCerveza; } catch { datos = { resumen: c.valor }; }
      const anio = datos?.anio != null ? String(datos.anio) : c.clave.replace(PREFIJO_ARCHIVO, "").split("_")[0];
      return { id: c.id, anio, datos: datos ?? {} };
    });
}

/** Resumen que se guarda en AppConfig al archivar el año. */
export function resumenArchivo(anio: number, cuentas: readonly CuentaCerveza[], pagos: readonly CervezaPago[], precio: number): DatosArchivoCerveza {
  const nombrePorClave = Object.fromEntries(cuentas.map(c => [c.id, c.nombre]));
  return {
    anio,
    total: cuentas.reduce((s, c) => s + c.cervezas, 0),
    precio,
    entradas: cuentas
      .filter(c => c.cervezas > 0 || c.pagado !== 0)
      .map(c => ({ nombre: c.nombre, integrante_id: c.integranteId, cervezas: c.cervezas, pagado: c.pagado })),
    pagos: pagos.map(p => ({
      nombre: nombrePorClave[claveCuenta(p.integrante_id)],
      integrante_id: p.integrante_id,
      importe: p.importe,
      fecha: p.fecha,
      notas: p.notas,
    })),
  };
}
