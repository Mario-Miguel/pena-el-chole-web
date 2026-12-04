// Movido a src/features/finanzas (logica.ts y api.ts). Se re-exporta para el código viejo.
export {
  CUOTA_MENSUAL_KEY, CUOTA_MENSUAL_POR_DEFECTO, MESES, claveMes, conceptoMes, parseImporte, formatoEuros,
} from "@/features/finanzas/logica";
export { cargarCuotaMensual, guardarCuotaMensual } from "@/features/finanzas/api";
