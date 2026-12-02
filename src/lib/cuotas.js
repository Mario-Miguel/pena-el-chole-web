import { api } from "@/api/client";

// Cuota mensual de la peña. Se guarda en AppConfig y la edita un admin en
// Admin → Ajustes → General. El backend usa este mismo valor cuando un
// integrante marca un mes como pagado (no se fía del importe que mande el front).
export const CUOTA_MENSUAL_KEY = "cuota_importe";
export const CUOTA_MENSUAL_POR_DEFECTO = 10;

export const MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

/** (2026, 4) -> "2026-05" (mesIndex empieza en 0) */
export const claveMes = (anio, mesIndex) => `${anio}-${String(mesIndex + 1).padStart(2, "0")}`;

/** "2026-05" -> "Cuota Mayo 2026" (igual que lo guarda el backend) */
export const conceptoMes = (mes) => {
  const [anio, m] = mes.split("-");
  return `Cuota ${MESES[parseInt(m, 10) - 1]} ${anio}`;
};

export const parseImporte = (valor) => {
  const n = parseFloat(String(valor ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
};

export async function cargarCuotaMensual() {
  const configs = await api.entities.AppConfig.filter({ clave: CUOTA_MENSUAL_KEY });
  return configs.length > 0 ? (parseImporte(configs[0].valor) ?? CUOTA_MENSUAL_POR_DEFECTO) : CUOTA_MENSUAL_POR_DEFECTO;
}

export async function guardarCuotaMensual(importe) {
  const valor = String(importe);
  const existing = await api.entities.AppConfig.filter({ clave: CUOTA_MENSUAL_KEY });
  if (existing.length > 0) return api.entities.AppConfig.update(existing[0].id, { valor });
  return api.entities.AppConfig.create({ clave: CUOTA_MENSUAL_KEY, valor });
}

export const formatoEuros = (n) => `${(n || 0).toFixed(2).replace(".", ",")}€`;
