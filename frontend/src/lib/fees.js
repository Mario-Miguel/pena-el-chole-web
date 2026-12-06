// Movido a src/features/finance (logica.ts y api.ts). Se re-exporta para el código viejo.
export {
  MONTHLY_FEE_KEY, DEFAULT_MONTHLY_FEE, MONTHS, monthKey, monthConcept, parseAmount, formatEuros,
} from "@/features/finance/logic";
export { loadMonthlyFee, saveMonthlyFee } from "@/features/finance/api";
