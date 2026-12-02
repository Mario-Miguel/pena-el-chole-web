/**
 * Utilidades centralizadas de cálculo financiero.
 * Evita duplicación de lógica entre componentes de contabilidad, tickets y balances.
 */

/** Convierte cualquier valor a número seguro (NaN → 0). */
export function toNum(v) {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
}

/** Formatea un valor como moneda europea (ej: 1234.5 → "1.234,50 €"). */
export function fmt(v) {
  return toNum(v).toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
}

/**
 * Categorías de los movimientos de Contabilidad, en el orden en que se
 * muestran en el desglose. Las que no estén aquí salen al final con su clave.
 */
export const CATEGORIAS_FINANZAS = {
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
export function etiquetaCategoria(categoria) {
  return CATEGORIAS_FINANZAS[categoria] || categoria || "Otros";
}

/** Suma total de ingresos de una lista de movimientos. */
export function calcIngresos(movimientos = []) {
  return movimientos
    .filter(m => m.tipo === "ingreso")
    .reduce((s, m) => s + toNum(m.cantidad), 0);
}

/** Suma total de gastos de una lista de movimientos. */
export function calcGastos(movimientos = []) {
  return movimientos
    .filter(m => m.tipo === "gasto")
    .reduce((s, m) => s + toNum(m.cantidad), 0);
}

/** Balance neto = ingresos − gastos. */
export function calcBalance(movimientos = []) {
  return calcIngresos(movimientos) - calcGastos(movimientos);
}

/** Agrupa movimientos por categoría, devolviendo { categoria, ingresos, gastos }[]. */
export function agruparPorCategoria(movimientos = []) {
  const map = {};
  for (const m of movimientos) {
    const cat = m.categoria || "otros";
    if (!map[cat]) map[cat] = { categoria: cat, ingresos: 0, gastos: 0 };
    if (m.tipo === "ingreso") map[cat].ingresos += toNum(m.cantidad);
    else if (m.tipo === "gasto") map[cat].gastos += toNum(m.cantidad);
  }
  // Orden fijo de CATEGORIAS_FINANZAS; las desconocidas, al final
  const orden = Object.keys(CATEGORIAS_FINANZAS);
  const pos = (c) => (orden.includes(c) ? orden.indexOf(c) : orden.length);
  return Object.values(map).sort((a, b) => pos(a.categoria) - pos(b.categoria));
}

/**
 * Totales de un Presupuesto (solo las partidas de Finanzas: las del Panel de
 * cargos llevan "apartado" y otro formato).
 */
export function totalesPresupuesto(ppto) {
  const partidas = (ppto?.partidas || []).filter(p => !p.apartado);
  const ingresos = ppto?.ingresos || [];
  const sum = (lista, campo) => lista.reduce((s, x) => s + toNum(x[campo]), 0);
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
 * Calcula el total de una línea de ticket considerando descuento e IVA.
 * @param {object} item - { precio, cantidad, iva, descuento, precio_incluye_iva }
 * @returns {{ base: number, iva: number, total: number }}
 */
export function calcLineaTicket(item = {}) {
  const precio = toNum(item.precio);
  const cantidad = toNum(item.cantidad) || 1;
  const descuento = toNum(item.descuento);
  const ivaPct = toNum(item.iva);

  const bruto = precio * cantidad;
  const trasDescuento = Math.max(0, bruto - descuento);

  let base, ivaAmount;
  if (item.precio_incluye_iva) {
    base = trasDescuento / (1 + ivaPct / 100);
    ivaAmount = trasDescuento - base;
  } else {
    base = trasDescuento;
    ivaAmount = base * (ivaPct / 100);
  }

  return {
    base: Math.round(base * 100) / 100,
    iva: Math.round(ivaAmount * 100) / 100,
    total: Math.round((base + ivaAmount) * 100) / 100,
  };
}

/** Calcula totales de un ticket completo a partir de sus líneas. */
export function calcTotalesTicket(items = []) {
  return items.reduce(
    (acc, item) => {
      const linea = calcLineaTicket(item);
      acc.base += linea.base;
      acc.iva += linea.iva;
      acc.total += linea.total;
      return acc;
    },
    { base: 0, iva: 0, total: 0 }
  );
}