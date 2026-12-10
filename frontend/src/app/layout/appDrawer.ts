// Selección de apps del cajón (en localStorage, sincronizada con el servidor;
// ver app/preferences). El tamaño del icono es del dispositivo.
// Ajustes también la lee y la escribe (vía el shim components/layout/AppDrawer).

import { ALL_PAGES } from "@/lib/menuConfig";
import { writePreference } from "@/app/preferences";

export const DRAWER_KEY = "pena_drawer_apps_v1";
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
export function readDrawerApps(): string[] {
  const apps = leerLista(DRAWER_KEY);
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
  localStorage.setItem(DRAWER_KEY, JSON.stringify(todas));
  localStorage.setItem(CLAVE_CONOCIDAS, JSON.stringify([...conocidas, ...nuevas]));
  return todas;
}

export function saveDrawerApps(apps: string[]) {
  writePreference(DRAWER_KEY, JSON.stringify(apps));
  writePreference(CLAVE_CONOCIDAS, JSON.stringify(todasLasPaginas()));
  window.dispatchEvent(new Event("drawerAppsChanged"));
}

export function allDrawerApps(): string[] {
  return todasLasPaginas();
}

/** Tamaño (px) del icono del botón del cajón, configurable en Ajustes. */
export function readDrawerIconSize(): number {
  return TAMANOS_ICONO[localStorage.getItem(CLAVE_TAMANO_ICONO) || "xl"] ?? TAMANOS_ICONO.xl;
}
