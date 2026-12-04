// Carpetas de tickets (2025, Verano 2024...). Solo existen en este
// dispositivo (localStorage); el ticket guarda el nombre en `carpeta`.

import { useCallback, useState } from "react";

const CLAVE = "tickets_carpetas_v1";

function leerCarpetas(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function guardar(carpetas: string[]) {
  localStorage.setItem(CLAVE, JSON.stringify(carpetas));
  return carpetas;
}

export function useCarpetas() {
  const [carpetas, setCarpetas] = useState<string[]>(leerCarpetas);

  /** Devuelve false si el nombre está vacío o ya existe. */
  const crear = useCallback((nombre: string) => {
    const limpio = nombre.trim();
    if (!limpio || carpetas.includes(limpio)) return false;
    setCarpetas(guardar([...carpetas, limpio].sort((a, b) => b.localeCompare(a))));
    return true;
  }, [carpetas]);

  const borrar = useCallback((nombre: string) => {
    setCarpetas(prev => guardar(prev.filter(c => c !== nombre)));
  }, []);

  return { carpetas, crear, borrar };
}
