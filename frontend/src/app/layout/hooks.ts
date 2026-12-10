// Hooks del shell: valores guardados en localStorage que otras partes de la app
// cambian y anuncian con eventos de `window` (uiPrefChanged, appLabelsChanged...).

import { getPref } from "@/lib/uiPrefs";
import { getStoredLabels, getStoredName } from "@/lib/appConfig";
import { getSavedMenuOrder } from "@/lib/menuConfig";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { useSyncedValue } from "@/shared/hooks/useWindowEvent";
import type { Labels } from "./navigation";
import type { UiPrefs } from "./types";

/** Booleano en localStorage ("true"/"false"). */
export function readBoolean(clave: string): boolean {
  return localStorage.getItem(clave) === "true";
}

export function useLabels(): Labels {
  return useSyncedValue<Labels>(() => getStoredLabels() ?? {}, ["appLabelsChanged"]);
}

/** Orden del menú elegido en Ajustes (o llegado del servidor). */
export function useMenuOrder(): string[] {
  return useSyncedValue(() => getSavedMenuOrder() as string[], ["menuOrderChanged"]);
}

export function useAppName(): string {
  return useSyncedValue(getStoredName, ["appNombreChanged"]);
}

function leerPreferencias(): UiPrefs {
  return {
    botonTema: getPref("pena_show_theme_toggle", true),
    busqueda: getPref("pena_show_search", false),
    campanaNotificaciones: getPref("pena_show_notif_bell", true),
    avatar: getPref("pena_show_avatar", true),
    hamburguesa: getPref("pena_show_hamburger", false),
    instagram: getPref("pena_show_instagram", false),
    tiktok: getPref("pena_show_tiktok", false),
    migasDePan: getPref("pena_show_breadcrumbs", false),
    burbujaChat: getPref("pena_burbuja_chat", false),
    burbujaNotas: getPref("pena_burbuja_notas", false),
    notasEnCabecera: getPref("pena_show_notas_header", false),
  };
}

/** Preferencias de UI por dispositivo (Ajustes). `pena_burbuja_chat_changed` es el evento antiguo. */
export function useUiPrefs(): UiPrefs {
  return useSyncedValue(leerPreferencias, ["uiPrefChanged", "pena_burbuja_chat_changed"]);
}

export interface BottomBarState {
  /** Accesos directos activados (pena_bottom_nav_hidden ≠ "true"). */
  accesosVisibles: boolean;
  /** Modo cajón de apps (solo el botón de la cuadrícula). */
  modoCajon: boolean;
  /** Texto "Apps" bajo el botón del cajón. */
  etiquetaCajon: boolean;
  /** Si la barra se pinta (en móvil). */
  mostrada: boolean;
}

function leerEstadoBarra(): BottomBarState {
  const accesosVisibles = !readBoolean("pena_bottom_nav_hidden");
  const modoCajon = getPref("pena_show_app_drawer", true);
  return {
    accesosVisibles,
    modoCajon,
    etiquetaCajon: getPref("pena_show_apps_label", false),
    mostrada: accesosVisibles || modoCajon,
  };
}

export function useBottomBarState(): BottomBarState {
  return useSyncedValue(leerEstadoBarra, ["uiPrefChanged", "bottomNavVisibilityChanged"]);
}

/** Móvil o tablet en horizontal: la barra inferior pasa a ser una columna a la izquierda. */
export function useLandscape(): boolean {
  return useMediaQuery("(orientation: landscape) and (max-width: 1024px)");
}
