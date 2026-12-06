import { useState } from "react";
import { addPending, clearPending, removePending, pendingTotal } from "./logic";
import type { PendingItems } from "./types";

/** Cervezas apuntadas en el móvil que aún no se han guardado. */
export function usePending() {
  const [pendientes, setPendientes] = useState<PendingItems>({});
  return {
    pendientes,
    total: pendingTotal(pendientes),
    anadir: (clave: string, tipo: string | null) => setPendientes(p => addPending(p, clave, tipo)),
    quitar: (clave: string) => setPendientes(p => removePending(p, clave)),
    limpiar: (clave: string) => setPendientes(p => clearPending(p, clave)),
    vaciar: () => setPendientes({}),
  };
}
