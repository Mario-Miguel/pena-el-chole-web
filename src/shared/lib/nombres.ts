// Iniciales de un nombre para los avatares sin foto.

/** "Pepe Pérez" → "PP"; vacío → "?". */
export function iniciales(nombre: string | null | undefined): string {
  if (!nombre) return "?";
  return nombre.split(" ").filter(Boolean).map(n => n[0]).join("").substring(0, 2).toUpperCase() || "?";
}

/** "pepe" → "P"; vacío → "?". */
export const inicial = (nombre: string | null | undefined): string => (nombre?.trim()[0] ?? "?").toUpperCase();
