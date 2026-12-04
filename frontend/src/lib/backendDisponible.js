import { useEffect, useSyncExternalStore } from "react";

// Lleva la cuenta de qué entidades todavía no tienen endpoint en el backend.
// Una entidad se marca como "no implementada" cuando su listado responde 404
// (un endpoint de colección que existe nunca devuelve 404). El resultado se
// recuerda hasta recargar la página.

const noImplementadas = new Set();
const comprobadas = new Map(); // entidad -> Promise
const suscriptores = new Set();
let version = 0;

function avisar() {
  version++;
  suscriptores.forEach(cb => cb());
}

export function marcarNoImplementada(entidad) {
  if (noImplementadas.has(entidad)) return;
  noImplementadas.add(entidad);
  comprobadas.set(entidad, Promise.resolve(false));
  avisar();
}

export function marcarImplementada(entidad) {
  if (!comprobadas.has(entidad)) comprobadas.set(entidad, Promise.resolve(true));
}

export const estaNoImplementada = (entidad) => noImplementadas.has(entidad);

/**
 * Pregunta al backend (una sola vez por entidad) si existe el endpoint.
 * `probar` es la petición de listado; se inyecta desde client.js para no
 * crear una dependencia circular.
 */
let probar = null;
export function configurarSonda(fn) { probar = fn; }

export function comprobarEntidad(entidad) {
  if (!comprobadas.has(entidad)) {
    // probar() ya marca la entidad si responde 404; cualquier otro error
    // (red caída, 403...) no cuenta como "no implementada".
    comprobadas.set(entidad, (probar ? probar(entidad) : Promise.resolve())
      .then(() => !noImplementadas.has(entidad))
      .catch(() => !noImplementadas.has(entidad)));
  }
  return comprobadas.get(entidad);
}

function suscribir(cb) {
  suscriptores.add(cb);
  return () => suscriptores.delete(cb);
}

/** Devuelve las entidades de la lista que el backend aún no tiene. */
export function useEntidadesNoImplementadas(entidades) {
  const clave = entidades.join(",");
  useEffect(() => {
    entidades.forEach(comprobarEntidad);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);
  useSyncExternalStore(suscribir, () => version);
  return entidades.filter(e => noImplementadas.has(e));
}
