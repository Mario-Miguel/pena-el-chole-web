import { useState } from "react";
import { anadirPendiente, limpiarPendientes, quitarPendiente, totalPendientes } from "./logica";
import type { Pendientes } from "./tipos";

/** Cervezas apuntadas en el móvil que aún no se han guardado. */
export function usePendientes() {
  const [pendientes, setPendientes] = useState<Pendientes>({});
  return {
    pendientes,
    total: totalPendientes(pendientes),
    anadir: (clave: string, tipo: string | null) => setPendientes(p => anadirPendiente(p, clave, tipo)),
    quitar: (clave: string) => setPendientes(p => quitarPendiente(p, clave)),
    limpiar: (clave: string) => setPendientes(p => limpiarPendientes(p, clave)),
    vaciar: () => setPendientes({}),
  };
}
