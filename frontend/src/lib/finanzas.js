// Movido a src/features/finanzas/logica.ts. Se re-exporta para el código viejo.
export {
  toNum, fmt, CATEGORIAS_FINANZAS, etiquetaCategoria, calcIngresos, calcGastos, calcBalance,
  agruparPorCategoria, totalesPresupuesto, calcLineaTicket, calcTotalesTicket,
} from "@/features/finanzas/logica";
