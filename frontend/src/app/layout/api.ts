// Entidades que lee el shell. AppConfig e Integrante son las compartidas
// (@/api/config y @/features/members/api).

import { useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { entityKeys, defineEntity } from "@/api/entities";
import { AppConfigs, useConfigValue } from "@/api/config";
import { DISABLED_PAGES_CONFIG_KEY } from "@/lib/menuConfig";
import { useWindowEvent } from "@/shared/hooks/useWindowEvent";
import type { SearchDocument } from "./types";

export const SearchDocuments = defineEntity<SearchDocument>("Documento");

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
export function useDisabledPages(): string[] {
  const qc = useQueryClient();
  const { valor } = useConfigValue(DISABLED_PAGES_CONFIG_KEY);
  useWindowEvent(["menuConfigChanged"], () => {
    void qc.invalidateQueries({ queryKey: entityKeys.all(AppConfigs.nombre) });
  });
  return useMemo(() => parsearLista(valor), [valor]);
}
