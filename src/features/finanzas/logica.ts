// Cálculos puros de Finanzas: dinero, cuotas, libro de caja, presupuesto,
// Contabilidad (consolidado de toda la peña) y Tesorería. Sin React.
// src/lib/finanzas.js y src/lib/cuotas.js re-exportan desde aquí.

import { calcularCuentas, claveCuenta } from "@/lib/cerveza";
import type {
  BalanceUsuario, Cuota, IngresoPresupuesto, MovimientoCaja, MovimientoContable,
  MovimientoTesoreria, PagoRegistrado, PartidaPresupuesto, PendienteProveedores, Presupuesto,
} from "./tipos";
import type {
  CervezaPago, ConsumoCerveza, DeudaProveedor, Integrante, ItemCompra, LoteCerveza,
  Loteria, Proveedor, TalonarioLoteria, TicketFactura,
} from "./fuentes";

// ═════════════════════════════ Dinero ═════════════════════════════

/** Convierte cualquier valor a número seguro (NaN → 0). */
export function toNum(v: unknown): number {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? ""));
  return Number.isFinite(n) ? n : 0;
}

/** Formatea un valor como moneda europea (ej: 1234.5 → "1.234,50 €"). */
export function fmt(v: unknown): string {
  return toNum(v).toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
}

/**
 * Categorías de los movimientos de Contabilidad, en el orden en que se
 * muestran en el desglose. Las que no estén aquí salen al final con su clave.
 */
export const CATEGORIAS_FINANZAS: Record<string, string> = {
  cuota:      "Cuotas",
  cerveza:    "Cerveza",
  loteria:    "Lotería",
  donacion:   "Donaciones",
  subvencion: "Subvenciones",
  evento:     "Eventos",
  ticket:     "Tickets y facturas",
  compra:     "Compras",
  deuda:      "Pagos a proveedores",
  otros:      "Otros",
};

/** Nombre legible de una categoría de movimiento. */
export function etiquetaCategoria(categoria: string | null | undefined): string {
  return (categoria && CATEGORIAS_FINANZAS[categoria]) || categoria || "Otros";
}

interface ConTipo { tipo?: string | null; cantidad?: unknown; categoria?: string | null }

/** Suma total de ingresos de una lista de movimientos. */
export function calcIngresos(movimientos: readonly ConTipo[] = []): number {
  return movimientos.filter(m => m.tipo === "ingreso").reduce((s, m) => s + toNum(m.cantidad), 0);
}

/** Suma total de gastos de una lista de movimientos. */
export function calcGastos(movimientos: readonly ConTipo[] = []): number {
  return movimientos.filter(m => m.tipo === "gasto").reduce((s, m) => s + toNum(m.cantidad), 0);
}

/** Balance neto = ingresos − gastos. */
export function calcBalance(movimientos: readonly ConTipo[] = []): number {
  return calcIngresos(movimientos) - calcGastos(movimientos);
}

export interface TotalCategoria { categoria: string; ingresos: number; gastos: number }

/** Agrupa movimientos por categoría, en el orden de CATEGORIAS_FINANZAS. */
export function agruparPorCategoria(movimientos: readonly ConTipo[] = []): TotalCategoria[] {
  const mapa: Record<string, TotalCategoria> = {};
  for (const m of movimientos) {
    const cat = m.categoria || "otros";
    if (!mapa[cat]) mapa[cat] = { categoria: cat, ingresos: 0, gastos: 0 };
    if (m.tipo === "ingreso") mapa[cat].ingresos += toNum(m.cantidad);
    else if (m.tipo === "gasto") mapa[cat].gastos += toNum(m.cantidad);
  }
  // Orden fijo de CATEGORIAS_FINANZAS; las desconocidas, al final
  const orden = Object.keys(CATEGORIAS_FINANZAS);
  const pos = (c: string) => (orden.includes(c) ? orden.indexOf(c) : orden.length);
  return Object.values(mapa).sort((a, b) => pos(a.categoria) - pos(b.categoria));
}

// ═════════════════════════════ Tickets ═════════════════════════════

export interface LineaTicket {
  precio?: unknown;
  cantidad?: unknown;
  iva?: unknown;
  descuento?: unknown;
  precio_incluye_iva?: boolean;
}

/**
 * Total de una línea de ticket considerando descuento (en euros) e IVA (vacío = 0%).
 * OJO: no es la fórmula de la página Tickets (allí descuento en % e IVA vacío = 21%);
 * Tickets usa la suya en features/tickets. Contabilidad no usa esta: suma el `importe` guardado.
 */
export function calcLineaTicket(item: LineaTicket = {}): { base: number; iva: number; total: number } {
  const precio = toNum(item.precio);
  const cantidad = toNum(item.cantidad) || 1;
  const descuento = toNum(item.descuento);
  const ivaPct = toNum(item.iva);

  const bruto = precio * cantidad;
  const trasDescuento = Math.max(0, bruto - descuento);

  let base: number, ivaImporte: number;
  if (item.precio_incluye_iva) {
    base = trasDescuento / (1 + ivaPct / 100);
    ivaImporte = trasDescuento - base;
  } else {
    base = trasDescuento;
    ivaImporte = base * (ivaPct / 100);
  }

  return {
    base: Math.round(base * 100) / 100,
    iva: Math.round(ivaImporte * 100) / 100,
    total: Math.round((base + ivaImporte) * 100) / 100,
  };
}

/** Totales de un ticket completo a partir de sus líneas. */
export function calcTotalesTicket(items: readonly LineaTicket[] = []): { base: number; iva: number; total: number } {
  return items.reduce<{ base: number; iva: number; total: number }>(
    (acc, item) => {
      const linea = calcLineaTicket(item);
      acc.base += linea.base;
      acc.iva += linea.iva;
      acc.total += linea.total;
      return acc;
    },
    { base: 0, iva: 0, total: 0 },
  );
}

// ═════════════════════════════ Cuotas ═════════════════════════════

// Cuota mensual de la peña. Se guarda en AppConfig y la edita un admin en
// Admin → Ajustes → General. El backend usa este mismo valor cuando un
// integrante marca un mes como pagado (no se fía del importe que mande el front).
export const CUOTA_MENSUAL_KEY = "cuota_importe";
export const CUOTA_MENSUAL_POR_DEFECTO = 10;

export const MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
] as const;

/** (2026, 4) -> "2026-05" (mesIndex empieza en 0) */
export const claveMes = (anio: number, mesIndex: number) => `${anio}-${String(mesIndex + 1).padStart(2, "0")}`;

/** "2026-05" -> "Cuota Mayo 2026" (igual que lo guarda el backend) */
export const conceptoMes = (mes: string) => {
  const [anio, m] = mes.split("-");
  return `Cuota ${MESES[parseInt(m, 10) - 1]} ${anio}`;
};

export const parseImporte = (valor: unknown): number | null => {
  const n = parseFloat(String(valor ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
};

/** 12.5 -> "12,50€" */
export const formatoEuros = (n: number | null | undefined) => `${(n || 0).toFixed(2).replace(".", ",")}€`;

/** Importes que se ofrecen al crear una cuota. */
export const IMPORTES_PRESET = [10, 15, 20, 25, 30, 40, 50, 60, 80, 100] as const;

export const sumaImportes = (cuotas: readonly Pick<Cuota, "importe">[]) =>
  cuotas.reduce((s, c) => s + toNum(c.importe), 0);

/** Agrupa cuotas por nombre del integrante (en el orden en que aparecen). */
export function agruparPorIntegrante(cuotas: readonly Cuota[]): Array<[string, Cuota[]]> {
  const grupos = new Map<string, Cuota[]>();
  for (const c of cuotas) {
    const lista = grupos.get(c.integrante_nombre) ?? [];
    lista.push(c);
    grupos.set(c.integrante_nombre, lista);
  }
  return [...grupos.entries()];
}

/** Integrantes que pagan cuota (socios y cargos), por nombre. */
export function integrantesConCuota<T extends { nombre: string; categoria?: string | null }>(integrantes: readonly T[]): T[] {
  return integrantes
    .filter(m => m.categoria === "socios" || m.categoria === "cargos")
    .sort((a, b) => a.nombre.localeCompare(b.nombre));
}

/** Cuota de cada mes ("2026-05") del integrante. */
export function cuotasPorMes(cuotas: readonly Cuota[]): Record<string, Cuota> {
  const m: Record<string, Cuota> = {};
  cuotas.filter(c => c.mes).forEach(c => { m[c.mes as string] = c; });
  return m;
}

/** Cuotas mensuales pagadas de un año y su total. */
export function pagadasDelAnio(cuotas: readonly Cuota[], anio: number) {
  const pagadas = cuotas.filter(c => c.mes?.startsWith(`${anio}-`) && c.pagada);
  return { pagadas, total: sumaImportes(pagadas) };
}

// ═════════════════════════════ Libro de caja ═════════════════════════════

export const CATEGORIAS_CAJA = {
  cuota:      "Cuota",
  compra:     "Compra",
  donacion:   "Donación",
  subvencion: "Subvención",
  evento:     "Evento",
  deuda:      "Deuda",
  otros:      "Otros",
} as const;
export type CategoriaCaja = keyof typeof CATEGORIAS_CAJA;

export function filtrarMovimientosCaja(movimientos: readonly MovimientoCaja[], mes: string, categoria: string) {
  return movimientos.filter(m =>
    (!mes || m.fecha?.startsWith(mes)) && (!categoria || m.categoria === categoria));
}

export function resumenCaja(movimientos: readonly MovimientoCaja[]) {
  const cantidades = movimientos.map(m => toNum(m.cantidad));
  return {
    saldo: cantidades.reduce((s, n) => s + n, 0),
    ingresos: cantidades.filter(n => n > 0).reduce((s, n) => s + n, 0),
    gastos: cantidades.filter(n => n < 0).reduce((s, n) => s + Math.abs(n), 0),
  };
}

// ═════════════════════════════ Presupuesto ═════════════════════════════

export const CATEGORIAS_PRESUPUESTO = ["Materiales", "Transporte", "Servicios", "Alimentación", "Decoración", "Otros"] as const;

// Las partidas con apartado son las del Panel de cargos (PanelPresupuesto):
// en Finanzas no se muestran ni se tocan, pero se conservan al guardar.
export const esDelPanelCargos = (p: PartidaPresupuesto | null | undefined) => !!p?.apartado;

/** Totales de las líneas que se editan en Finanzas. */
export function totalesLineas(partidas: readonly PartidaPresupuesto[], ingresos: readonly IngresoPresupuesto[]) {
  const sum = (lista: readonly (PartidaPresupuesto | IngresoPresupuesto)[], campo: "importe_estimado" | "importe_real") =>
    lista.reduce((s, x) => s + toNum(x[campo]), 0);
  const gastoPrevisto = sum(partidas, "importe_estimado");
  const gastoReal = sum(partidas, "importe_real");
  const ingresoPrevisto = sum(ingresos, "importe_estimado");
  const ingresoReal = sum(ingresos, "importe_real");
  return {
    gastoPrevisto, gastoReal, ingresoPrevisto, ingresoReal,
    balancePrevisto: ingresoPrevisto - gastoPrevisto,
    balanceReal: ingresoReal - gastoReal,
  };
}

/**
 * Totales de un Presupuesto (solo las partidas de Finanzas: las del Panel de
 * cargos llevan "apartado" y otro formato).
 */
export function totalesPresupuesto(ppto: Partial<Presupuesto> | null | undefined) {
  return totalesLineas((ppto?.partidas || []).filter(p => !esDelPanelCargos(p)), ppto?.ingresos || []);
}

/** Contenido CSV (con BOM para Excel) de un presupuesto. */
export function csvPresupuesto(partidas: readonly PartidaPresupuesto[], ingresos: readonly IngresoPresupuesto[]): string {
  const t = totalesLineas(partidas, ingresos);
  const filas: unknown[][] = [
    ["Tipo", "Concepto", "Categoría", "Estimado (€)", "Real (€)"],
    ...ingresos.map(i => ["Ingreso", i.concepto || "", "", i.importe_estimado || 0, i.importe_real || 0]),
    ...partidas.map(p => ["Gasto", p.concepto || "", p.categoria || "", p.importe_estimado || 0, p.importe_real || 0]),
    [],
    ["Resumen", "", "", "", ""],
    ["Total Ingresos Estimado", "", "", t.ingresoPrevisto, ""],
    ["Total Ingresos Real", "", "", "", t.ingresoReal],
    ["Total Gastos Estimado", "", "", t.gastoPrevisto, ""],
    ["Total Gastos Real", "", "", "", t.gastoReal],
    ["Balance Real", "", "", "", t.balanceReal],
  ];
  const csv = filas.map(f => f.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  return "﻿" + csv;
}

// ═════════════════════════════ Contabilidad ═════════════════════════════

export const PRECIO_CERVEZA_KEY = "cerveza_precio";
/** Precio por defecto en Contabilidad si no hay `cerveza_precio` válido. */
export const PRECIO_CERVEZA_POR_DEFECTO = 1;

export const precioCervezaDeConfig = (valor: string | null | undefined) =>
  (valor ? parseFloat(valor) || PRECIO_CERVEZA_POR_DEFECTO : PRECIO_CERVEZA_POR_DEFECTO);

export interface FuentesContabilidad {
  movimientosCaja: readonly MovimientoCaja[];
  tickets: readonly TicketFactura[];
  cuotas: readonly Cuota[];
  integrantes: readonly Integrante[];
  /** Consumos sin archivar. */
  consumosCerveza: readonly ConsumoCerveza[];
  /** Todos los pagos (archivados incluidos): todos son dinero que entró. */
  pagosCerveza: readonly CervezaPago[];
  pagosRegistrados: readonly PagoRegistrado[];
  lotesCerveza: readonly LoteCerveza[];
  deudasProveedor: readonly DeudaProveedor[];
  loterias: readonly Loteria[];
  talonarios: readonly TalonarioLoteria[];
  proveedores: readonly Proveedor[];
  precioCerveza: number;
}

export interface Contabilidad {
  movimientos: MovimientoContable[];
  balances: BalanceUsuario[];
  /** Deudas con proveedores sin pagar: no restan del total, se enseñan aparte. */
  pendienteProveedores: PendienteProveedores;
}

/**
 * Junta en una sola lista los movimientos de dinero de toda la peña: caja,
 * tickets, cuotas, cerveza, pagos registrados, lotes de cerveza, pagos a
 * proveedores (solo deudas pagadas) y beneficio de lotería. A la vez calcula
 * el debe/haber de cada persona.
 */
export function consolidarContabilidad(f: FuentesContabilidad): Contabilidad {
  const movs: MovimientoContable[] = [];
  const usuarios: Record<string, BalanceUsuario> = {}; // nombre → { debe, haber, detalle }
  const nombreProveedor = Object.fromEntries(f.proveedores.map(p => [p.id, p.nombre]));

  const usuario = (nombre: string): BalanceUsuario => {
    if (!usuarios[nombre]) usuarios[nombre] = { nombre, debe: 0, haber: 0, detalle: [] };
    return usuarios[nombre];
  };

  // 1. Movimientos de caja manuales
  f.movimientosCaja.forEach(m => {
    const esIngreso = m.tipo === "ingreso" || toNum(m.cantidad) > 0;
    const importe = Math.abs(toNum(m.cantidad));
    movs.push({
      fecha: m.fecha, concepto: m.concepto, categoria: m.categoria || "otros",
      tipo: esIngreso ? "ingreso" : "gasto", cantidad: importe,
      usuario: m.usuario, fuente: "manual", notas: m.notas,
    });
    if (m.usuario) {
      const u = usuario(m.usuario);
      if (esIngreso) u.haber += importe; else u.debe += importe;
      u.detalle.push(`${esIngreso ? "+" : "−"}${fmt(importe)} · ${m.concepto}`);
    }
  });

  // 2. Tickets / facturas → gastos
  f.tickets.forEach(t => {
    const importe = toNum(t.importe);
    if (importe <= 0) return;
    movs.push({
      fecha: t.fecha || t.created_date, concepto: `Ticket: ${t.nombre || t.proveedor || "Sin nombre"}`,
      categoria: "ticket", tipo: "gasto", cantidad: importe,
      usuario: t.integrante_nombre, fuente: "ticket",
    });
    if (t.integrante_nombre) {
      const u = usuario(t.integrante_nombre);
      u.debe += importe;
      u.detalle.push(`−${fmt(importe)} · Ticket ${t.nombre || ""}`);
    }
  });

  // 3. Cuotas → ingresos si pagadas, debe si no
  f.cuotas.forEach(c => {
    const importe = toNum(c.importe);
    if (importe <= 0) return;
    if (c.pagada) {
      movs.push({
        fecha: c.fecha_pago || c.created_date, concepto: `Cuota: ${c.concepto || "Cuota"}`,
        categoria: "cuota", tipo: "ingreso", cantidad: importe,
        usuario: c.integrante_nombre, fuente: "cuota",
      });
      if (c.integrante_nombre) {
        const u = usuario(c.integrante_nombre);
        u.haber += importe;
        u.detalle.push(`+${fmt(importe)} · ${c.concepto}`);
      }
    } else if (c.integrante_nombre) {
      // Cuota pendiente: el usuario debe
      const u = usuario(c.integrante_nombre);
      u.debe += importe;
      u.detalle.push(`−${fmt(importe)} · Cuota pendiente: ${c.concepto}`);
    }
  });

  // 4. Cervezas: debe = cervezas × precio; haber = pagos del año en curso
  //    (consumos y pagos sin archivar)
  const cuentasCerveza = calcularCuentas(
    [...f.integrantes], [...f.consumosCerveza], f.pagosCerveza.filter(p => !p.archivado));
  const nombreCuenta: Record<string, string> = Object.fromEntries(cuentasCerveza.map(c => [c.id, c.nombre]));

  cuentasCerveza.forEach(ce => {
    const debeCerveza = ce.cervezas * f.precioCerveza;
    if (ce.nombre && (debeCerveza > 0 || ce.pagado > 0)) {
      const u = usuario(ce.nombre);
      u.debe += debeCerveza;
      u.haber += ce.pagado;
      if (debeCerveza > 0) u.detalle.push(`−${fmt(debeCerveza)} · Cervezas (${ce.cervezas} × ${fmt(f.precioCerveza)})`);
      if (ce.pagado > 0) u.detalle.push(`+${fmt(ce.pagado)} · Pago cerveza`);
    }
  });

  // Pagos de cerveza como movimientos (todos, también los archivados)
  f.pagosCerveza.forEach(p => {
    const importe = toNum(p.importe);
    if (importe === 0) return;
    const nombre = nombreCuenta[claveCuenta(p.integrante_id)]
      || f.integrantes.find(i => i.id === p.integrante_id)?.nombre || "";
    // Los importes negativos son correcciones (descuentos) de pagos anteriores
    movs.push({
      fecha: p.fecha || p.created_date,
      concepto: `${importe < 0 ? "Corrección pago cerveza" : "Pago cerveza"}: ${nombre}`,
      categoria: "cerveza", tipo: importe < 0 ? "gasto" : "ingreso", cantidad: Math.abs(importe),
      usuario: nombre, fuente: "cerveza",
    });
  });

  // 5. Pagos registrados → ingresos
  f.pagosRegistrados.forEach(p => {
    const importe = toNum(p.importe);
    if (importe <= 0) return;
    movs.push({
      fecha: p.created_date, concepto: `Pago: ${p.nota || p.persona || ""}`,
      categoria: "otros", tipo: "ingreso", cantidad: importe,
      usuario: p.persona, fuente: "pago",
    });
    if (p.persona) {
      const u = usuario(p.persona);
      u.haber += importe;
      u.detalle.push(`+${fmt(importe)} · Pago registrado`);
    }
  });

  // 6. Lotes de cerveza → gastos
  f.lotesCerveza.forEach(l => {
    const coste = toNum(l.coste);
    if (coste <= 0) return;
    movs.push({
      fecha: l.fecha || l.created_date, concepto: `Lote cerveza: ${l.tipo || ""}`,
      categoria: "cerveza", tipo: "gasto", cantidad: coste,
      fuente: "compra",
    });
  });

  // 7. Deudas con proveedores: solo las pagadas son dinero que ha salido.
  //    Las pendientes se cuentan aparte (pendienteProveedores).
  const pendienteProveedores: PendienteProveedores = { total: 0, cantidad: 0 };
  f.deudasProveedor.forEach(d => {
    const importe = toNum(d.importe);
    if (importe <= 0) return;
    if (!d.pagado) {
      pendienteProveedores.total += importe;
      pendienteProveedores.cantidad += 1;
      return;
    }
    movs.push({
      // Las pagadas antes de existir fecha_pago la tienen rellenada con su
      // última modificación (migración V24); el resto, por si acaso
      fecha: d.fecha_pago || d.updated_date || d.created_date,
      concepto: `Pago a proveedor: ${nombreProveedor[d.proveedor_id] || "Proveedor eliminado"}${d.concepto ? ` - ${d.concepto}` : ""}`,
      categoria: "deuda", tipo: "gasto", cantidad: importe,
      fuente: "deuda",
    });
  });

  // 8. Lotería → beneficio = (precio_participacion − precio_carroza) × vendidas
  f.loterias.forEach(lot => {
    const beneficio = toNum(lot.precio_participacion) - toNum(lot.precio_carroza);
    if (beneficio <= 0) return;
    const vendidas = f.talonarios
      .filter(t => t.loteria_id === lot.id)
      .reduce((s, t) => s + toNum(t.cantidad_vendida), 0);
    const totalBeneficio = beneficio * vendidas;
    if (totalBeneficio > 0) {
      movs.push({
        fecha: lot.created_date, concepto: `Beneficio lotería: ${lot.nombre || ""} (${vendidas} vend.)`,
        categoria: "loteria", tipo: "ingreso", cantidad: totalBeneficio,
        fuente: "loteria",
      });
    }
  });

  return { movimientos: movs, balances: Object.values(usuarios), pendienteProveedores };
}

/** Balance de un año según la contabilidad (para comparar con el presupuesto). */
export function balanceDelAnio(movimientos: readonly MovimientoContable[], anio: number): number {
  return calcBalance(movimientos.filter(m => m.fecha && new Date(m.fecha).getFullYear() === anio));
}

export const FUENTES_CONTABILIDAD: Record<string, string> = {
  manual: "Manual", ticket: "Ticket", cuota: "Cuota", cerveza: "Cerveza",
  loteria: "Lotería", pago: "Pago", deuda: "Proveedor", compra: "Compra",
};

export interface FiltroMovimientos { texto: string; categoria: string; tipo: string; fuente: string }

/** Filtra ("todas"/"todos" = sin filtro) y ordena por fecha descendente. */
export function filtrarMovimientosContables(movimientos: readonly MovimientoContable[], f: FiltroMovimientos) {
  const q = f.texto.toLowerCase();
  return movimientos
    .filter(m => {
      if (f.categoria !== "todas" && m.categoria !== f.categoria) return false;
      if (f.tipo !== "todos" && m.tipo !== f.tipo) return false;
      if (f.fuente !== "todas" && m.fuente !== f.fuente) return false;
      if (q && !`${m.concepto || ""} ${m.usuario || ""} ${m.notas || ""}`.toLowerCase().includes(q)) return false;
      return true;
    })
    .sort((a, b) => new Date(b.fecha || 0).getTime() - new Date(a.fecha || 0).getTime());
}

export type ClaveOrdenBalance = "debe" | "haber" | "balance";

export const balanceDe = (b: BalanceUsuario) => toNum(b.debe) - toNum(b.haber);

export function ordenarBalances(balances: readonly BalanceUsuario[], texto: string, clave: ClaveOrdenBalance, desc: boolean) {
  const valor = (b: BalanceUsuario) => (clave === "balance" ? balanceDe(b) : toNum(b[clave]));
  return balances
    .filter(b => !texto || b.nombre.toLowerCase().includes(texto.toLowerCase()))
    .sort((a, b) => (desc ? valor(b) - valor(a) : valor(a) - valor(b)));
}

// ═════════════════════════════ Tesorería ═════════════════════════════

export const MESES_CORTOS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"] as const;

/** Normaliza cuotas pagadas, compras hechas y caja a una lista por fecha descendente. */
export function movimientosTesoreria(
  cuotas: readonly Cuota[], compras: readonly ItemCompra[], caja: readonly MovimientoCaja[],
): MovimientoTesoreria[] {
  const items: MovimientoTesoreria[] = [];

  cuotas.forEach(c => {
    items.push({
      id: "cuota-" + c.id,
      fecha: c.fecha_pago || c.updated_date || c.created_date,
      concepto: `Cuota: ${c.concepto || "Sin concepto"} — ${c.integrante_nombre || ""}`,
      importe: toNum(c.importe),
      tipo: "ingreso",
      origen: "Cuotas",
    });
  });

  compras.forEach(co => {
    if (toNum(co.precio) <= 0) return;
    items.push({
      id: "compra-" + co.id,
      fecha: co.fecha_comprado || co.updated_date || co.created_date,
      concepto: `Compra: ${co.nombre}${co.comprador_nombre ? ` (${co.comprador_nombre})` : ""}`,
      importe: toNum(co.precio) * (toNum(co.cantidad) || 1),
      tipo: "gasto",
      origen: "Compras",
    });
  });

  // El campo con el importe de MovimientoCaja es `cantidad` (con signo)
  caja.forEach(m => {
    const cantidad = toNum(m.cantidad);
    items.push({
      id: "caja-" + m.id,
      fecha: m.fecha || m.created_date,
      concepto: m.concepto || "Movimiento de caja",
      importe: Math.abs(cantidad),
      tipo: (m.tipo === "ingreso" || cantidad > 0) ? "ingreso" : "gasto",
      origen: "Caja",
    });
  });

  return items.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
}

export function aniosDeMovimientos(movimientos: readonly { fecha: string }[]): number[] {
  const set = new Set(movimientos.map(m => new Date(m.fecha).getFullYear()).filter(Boolean));
  return [...set].sort((a, b) => b - a);
}

export function flujoMensual(movimientos: readonly MovimientoTesoreria[]) {
  const meses = MESES_CORTOS.map(mes => ({ mes: mes as string, ingresos: 0, gastos: 0 }));
  movimientos.forEach(m => {
    const mes = new Date(m.fecha).getMonth();
    if (m.tipo === "ingreso") meses[mes].ingresos += m.importe;
    else meses[mes].gastos += m.importe;
  });
  return meses;
}
