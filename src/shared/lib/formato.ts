// Formato de números, dinero y fechas en español. Usar siempre estas funciones
// en lugar de toFixed()/toLocaleString() sueltos.

import { format, isValid, parseISO } from "date-fns";
import { es } from "date-fns/locale";

/** Convierte cualquier valor a número (NaN → 0). */
export function aNumero(v: unknown): number {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? ""));
  return Number.isFinite(n) ? n : 0;
}

const fmtEuros = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" });
const fmtNumero = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 });

/** 1234.5 → "1234,50 €" */
export const euros = (v: unknown) => fmtEuros.format(aNumero(v));
/** Con signo explícito: "+12,00 €" / "-3,00 €" */
export const eurosConSigno = (v: unknown) => {
  const n = aNumero(v);
  return (n > 0 ? "+" : "") + fmtEuros.format(n);
};
export const numero = (v: unknown) => fmtNumero.format(aNumero(v));

function aFecha(v: string | number | Date | null | undefined): Date | null {
  if (v == null || v === "") return null;
  const d = v instanceof Date ? v : typeof v === "string" ? parseISO(v) : new Date(v);
  return isValid(d) ? d : null;
}

/** "03/12/2026" (o `patron` de date-fns). Devuelve "" si no hay fecha válida. */
export function fecha(v: string | number | Date | null | undefined, patron = "dd/MM/yyyy"): string {
  const d = aFecha(v);
  return d ? format(d, patron, { locale: es }) : "";
}
/** "3 dic 2026" */
export const fechaCorta = (v: string | number | Date | null | undefined) => fecha(v, "d MMM yyyy");
/** "03/12/2026 18:30" */
export const fechaHora = (v: string | number | Date | null | undefined) => fecha(v, "dd/MM/yyyy HH:mm");

/** Hoy en hora local como "2026-12-03" (toISOString daría la fecha UTC). */
export const hoyISO = () => format(new Date(), "yyyy-MM-dd");
