// Selección de apps del cajón (por dispositivo, en localStorage).
// Ajustes también la lee y la escribe (vía el shim components/layout/AppDrawer).

import { ALL_PAGES } from "@/lib/menuConfig";

export const CLAVE_CAJON = "pena_drawer_apps_v1";
const CLAVE_TAMANO_ICONO = "pena_drawer_icon_size";
const TAMANOS_ICONO: Record<string, number> = { sm: 26, md: 34, lg: 44, xl: 54 };

const todasLasPaginas = () => ALL_PAGES.map(p => p.page);

/** Páginas que el cajón ya conoce: las que falten en la selección las ha quitado el usuario. */
const CLAVE_CONOCIDAS = "pena_drawer_apps_conocidas";

function leerLista(clave: string): string[] | null {
  try {
    const lista: unknown = JSON.parse(localStorage.getItem(clave) ?? "null");
    return Array.isArray(lista) ? lista.filter((p): p is string => typeof p === "string") : null;
  } catch {
    return null;
  }
}

/**
 * Apps seleccionadas. Las páginas nuevas (que el cajón no conocía) se añaden
 * solas; las que el usuario quitó se respetan.
 */
export function leerAppsCajon(): string[] {
  const apps = leerLista(CLAVE_CAJON);
  if (!apps) return todasLasPaginas();
  const conocidas = leerLista(CLAVE_CONOCIDAS);
  if (!conocidas) {
    // Antes de existir CLAVE_CONOCIDAS todas las páginas se volvían a añadir al leer,
    // así que lo que falte ahora lo quitó el usuario.
    localStorage.setItem(CLAVE_CONOCIDAS, JSON.stringify(todasLasPaginas()));
    return apps;
  }
  const nuevas = todasLasPaginas().filter(p => !conocidas.includes(p));
  if (nuevas.length === 0) return apps;
  const todas = [...apps, ...nuevas.filter(p => !apps.includes(p))];
  localStorage.setItem(CLAVE_CAJON, JSON.stringify(todas));
  localStorage.setItem(CLAVE_CONOCIDAS, JSON.stringify([...conocidas, ...nuevas]));
  return todas;
}

export function guardarAppsCajon(apps: string[]) {
  localStorage.setItem(CLAVE_CAJON, JSON.stringify(apps));
  localStorage.setItem(CLAVE_CONOCIDAS, JSON.stringify(todasLasPaginas()));
  window.dispatchEvent(new Event("drawerAppsChanged"));
}

export function todasLasAppsCajon(): string[] {
  return todasLasPaginas();
}

/** Tamaño (px) del icono del botón del cajón, configurable en Ajustes. */
export function leerTamanoIconoCajon(): number {
  return TAMANOS_ICONO[localStorage.getItem(CLAVE_TAMANO_ICONO) || "xl"] ?? TAMANOS_ICONO.xl;
}
