import type { LucideIcon } from "lucide-react";
import type { EntidadBase } from "@/api/client";

/** Una entrada de navegación (barra lateral, menú, barra inferior, cajón). */
export interface ElementoMenu {
  /** Nombre de la página (= ruta sin la barra: "Inicio", "Finanzas"...). */
  pagina: string;
  etiqueta: string;
  icono: LucideIcon;
  emoji?: string;
  /** Entradas añadidas según el rol (área de cargo, panel de admin). */
  tipo?: "normal" | "cargo" | "admin";
}

/** Preferencias de la cabecera y las burbujas (src/lib/uiPrefs.js, por dispositivo). */
export interface PreferenciasUi {
  botonTema: boolean;
  busqueda: boolean;
  campanaNotificaciones: boolean;
  avatar: boolean;
  hamburguesa: boolean;
  instagram: boolean;
  tiktok: boolean;
  migasDePan: boolean;
  burbujaChat: boolean;
  burbujaNotas: boolean;
  notasEnCabecera: boolean;
}

/** Lo que la búsqueda global lee de Documento. */
export interface DocumentoBusqueda extends EntidadBase {
  nombre?: string | null;
  descripcion?: string | null;
  tipo?: string | null;
}
