// Hooks del shell: valores guardados en localStorage que otras partes de la app
// cambian y anuncian con eventos de `window` (uiPrefChanged, appLabelsChanged...).

import { getPref } from "@/lib/uiPrefs";
import { getStoredLabels, getStoredNombre } from "@/lib/appConfig";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { useValorSincronizado } from "@/shared/hooks/useEventoVentana";
import type { Etiquetas } from "./navegacion";
import type { PreferenciasUi } from "./tipos";

/** Booleano en localStorage ("true"/"false"). */
export function leerBooleano(clave: string): boolean {
  return localStorage.getItem(clave) === "true";
}

export function useEtiquetas(): Etiquetas {
  return useValorSincronizado<Etiquetas>(() => getStoredLabels() ?? {}, ["appLabelsChanged"]);
}

export function useNombreApp(): string {
  return useValorSincronizado(getStoredNombre, ["appNombreChanged"]);
}

function leerPreferencias(): PreferenciasUi {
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
export function usePreferenciasUi(): PreferenciasUi {
  return useValorSincronizado(leerPreferencias, ["uiPrefChanged", "pena_burbuja_chat_changed"]);
}

export interface EstadoBarraInferior {
  /** Accesos directos activados (pena_bottom_nav_hidden ≠ "true"). */
  accesosVisibles: boolean;
  /** Modo cajón de apps (solo el botón de la cuadrícula). */
  modoCajon: boolean;
  /** Texto "Apps" bajo el botón del cajón. */
  etiquetaCajon: boolean;
  /** Si la barra se pinta (en móvil). */
  mostrada: boolean;
}

function leerEstadoBarra(): EstadoBarraInferior {
  const accesosVisibles = !leerBooleano("pena_bottom_nav_hidden");
  const modoCajon = getPref("pena_show_app_drawer", true);
  return {
    accesosVisibles,
    modoCajon,
    etiquetaCajon: getPref("pena_show_apps_label", false),
    mostrada: accesosVisibles || modoCajon,
  };
}

export function useEstadoBarraInferior(): EstadoBarraInferior {
  return useValorSincronizado(leerEstadoBarra, ["uiPrefChanged", "bottomNavVisibilityChanged"]);
}

/** Móvil o tablet en horizontal: la barra inferior pasa a ser una columna a la izquierda. */
export function useApaisado(): boolean {
  return useMediaQuery("(orientation: landscape) and (max-width: 1024px)");
}
