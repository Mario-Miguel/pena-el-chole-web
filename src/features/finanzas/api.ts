// Entidades de Finanzas y consultas derivadas.

import { definirEntidad } from "@/api/entidades";
import { ConfiguracionesApp, useValorConfig, type AppConfig } from "@/api/configuracion";
import type { Cuota, MovimientoCaja, PagoRegistrado, Presupuesto } from "./tipos";
import { CUOTA_MENSUAL_KEY, CUOTA_MENSUAL_POR_DEFECTO, parseImporte } from "./logica";

export const Cuotas = definirEntidad<Cuota>("Cuota");
export const MovimientosCaja = definirEntidad<MovimientoCaja>("MovimientoCaja");
export const Presupuestos = definirEntidad<Presupuesto>("Presupuesto");
export const PagosRegistrados = definirEntidad<PagoRegistrado>("PagoRegistrado");

/**
 * Cuota mensual (Admin → Ajustes → General). El backend usa este mismo valor
 * cuando un integrante marca un mes como pagado.
 */
export function useCuotaMensual() {
  const { valor, isLoading } = useValorConfig(CUOTA_MENSUAL_KEY);
  const importe = isLoading ? null : (parseImporte(valor) ?? CUOTA_MENSUAL_POR_DEFECTO);
  return { importe, cargando: isLoading };
}

// Versiones con promesas, para el código viejo (AjustesGenerales) vía lib/cuotas.

export async function cargarCuotaMensual(): Promise<number> {
  const configs = await ConfiguracionesApp.cliente.filter({ clave: CUOTA_MENSUAL_KEY });
  return configs.length > 0 ? (parseImporte(configs[0].valor) ?? CUOTA_MENSUAL_POR_DEFECTO) : CUOTA_MENSUAL_POR_DEFECTO;
}

export async function guardarCuotaMensual(importe: number | string): Promise<AppConfig> {
  const valor = String(importe);
  const existentes = await ConfiguracionesApp.cliente.filter({ clave: CUOTA_MENSUAL_KEY });
  if (existentes.length > 0) return ConfiguracionesApp.cliente.update(existentes[0].id, { valor });
  return ConfiguracionesApp.cliente.create({ clave: CUOTA_MENSUAL_KEY, valor });
}
