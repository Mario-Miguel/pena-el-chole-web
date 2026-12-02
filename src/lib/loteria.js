// Utilidades de los talonarios de lotería.

/**
 * Clave del titular de un talonario, para agruparlos por persona.
 * Los de un socio se agrupan por integrante_id; los externos (comercios, etc.)
 * no tienen integrante, así que se agrupan por su nombre.
 */
export function claveTitular(talonario) {
  if (talonario.externo) {
    return `externo:${(talonario.integrante_nombre || "").trim().toLowerCase()}`;
  }
  return talonario.integrante_id || `sin-integrante:${talonario.integrante_nombre || ""}`;
}

/** Nombres de los externos que ya tienen talonarios (para sugerirlos al asignar). */
export function nombresExternos(talonarios) {
  const nombres = new Set();
  (talonarios || []).forEach(t => {
    if (t.externo && t.integrante_nombre) nombres.add(t.integrante_nombre.trim());
  });
  return [...nombres].sort((a, b) => a.localeCompare(b, "es"));
}
