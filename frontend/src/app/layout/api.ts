// Entidades que lee el shell. AppConfig e Integrante son las compartidas
// (@/api/configuracion y @/features/integrantes/api).

import { useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { clavesEntidad, definirEntidad } from "@/api/entidades";
import { ConfiguracionesApp, useValorConfig } from "@/api/configuracion";
import { DISABLED_PAGES_CONFIG_KEY } from "@/lib/menuConfig";
import { useEventoVentana } from "@/shared/hooks/useEventoVentana";
import type { DocumentoBusqueda } from "./tipos";

export const DocumentosBusqueda = definirEntidad<DocumentoBusqueda>("Documento");

function parsearLista(valor: string | null | undefined): string[] {
  if (!valor) return [];
  try {
    const lista: unknown = JSON.parse(valor);
    return Array.isArray(lista) ? lista.filter((p): p is string => typeof p === "string") : [];
  } catch {
    return [];
  }
}

/**
 * Páginas desactivadas por el admin (AppConfig `menu_desactivado`).
 * Se refresca por SSE y con el evento `menuConfigChanged` que lanza Admin.
 * Si falla la carga, no hay ninguna desactivada.
 */
export function usePaginasDesactivadas(): string[] {
  const qc = useQueryClient();
  const { valor } = useValorConfig(DISABLED_PAGES_CONFIG_KEY);
  useEventoVentana(["menuConfigChanged"], () => {
    void qc.invalidateQueries({ queryKey: clavesEntidad.todas(ConfiguracionesApp.nombre) });
  });
  return useMemo(() => parsearLista(valor), [valor]);
}
