// Entidades de Finanzas y consultas derivadas.

import { defineEntity } from "@/api/entities";
import { AppConfigs, useConfigValue, type AppConfig } from "@/api/config";
import type { Fee, CashMovement, RecordedPayment, Budget } from "./types";
import { MONTHLY_FEE_KEY, DEFAULT_MONTHLY_FEE, parseAmount } from "./logic";

export const Fees = defineEntity<Fee>("Cuota");
export const CashMovements = defineEntity<CashMovement>("MovimientoCaja");
export const Budgets = defineEntity<Budget>("Presupuesto");
export const RecordedPayments = defineEntity<RecordedPayment>("PagoRegistrado");

/**
 * Cuota mensual (Admin → Ajustes → General). El backend usa este mismo valor
 * cuando un integrante marca un mes como pagado.
 */
export function useMonthlyFee() {
  const { valor, isLoading } = useConfigValue(MONTHLY_FEE_KEY);
  const importe = isLoading ? null : (parseAmount(valor) ?? DEFAULT_MONTHLY_FEE);
  return { importe, cargando: isLoading };
}

// Versiones con promesas, para el código viejo (AjustesGenerales) vía lib/cuotas.

export async function loadMonthlyFee(): Promise<number> {
  const configs = await AppConfigs.client.filter({ clave: MONTHLY_FEE_KEY });
  return configs.length > 0 ? (parseAmount(configs[0].valor) ?? DEFAULT_MONTHLY_FEE) : DEFAULT_MONTHLY_FEE;
}

export async function saveMonthlyFee(importe: number | string): Promise<AppConfig> {
  const valor = String(importe);
  const existentes = await AppConfigs.client.filter({ clave: MONTHLY_FEE_KEY });
  if (existentes.length > 0) return AppConfigs.client.update(existentes[0].id, { valor });
  return AppConfigs.client.create({ clave: MONTHLY_FEE_KEY, valor });
}
