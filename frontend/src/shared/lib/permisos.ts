// Permisos derivados de la sesión. Centraliza las listas de cargos que antes
// se repetían en cada página (CARGOS_EDIT, CARGOS_PERMITIDOS...).

import { useAuth } from "@/components/auth/AuthContext";
import type { Sesion } from "@/api/client";

export type Cargo = "presidente" | "vicepresidente" | "tesorero" | "secretario" | "vocal" | (string & {});

/** Cargos de la junta: los que gestionan la mayoría de secciones. */
export const CARGOS_JUNTA: readonly Cargo[] = ["presidente", "vicepresidente", "secretario", "tesorero", "vocal"];
export const CARGOS_PRESIDENCIA: readonly Cargo[] = ["presidente", "vicepresidente"];
/**
 * Quién gestiona el dinero (además del admin): cuotas de todos los integrantes
 * y presupuestos. Igual que FeeService y BudgetService en el backend.
 */
export const CARGOS_FINANZAS: readonly Cargo[] = ["presidente", "vicepresidente", "tesorero"];

/** Admin o alguno de los `cargos`. Los usuarios de solo lectura nunca. */
export function tieneCargo(sesion: Sesion | null | undefined, cargos: readonly Cargo[]): boolean {
  if (!sesion || sesion.soloLectura) return false;
  return sesion.esAdmin || (!!sesion.cargo && cargos.includes(sesion.cargo));
}

export function usePermisos() {
  const { sesion } = useAuth();
  return {
    sesion,
    integranteId: sesion?.integranteId ?? null,
    esAdmin: !!sesion?.esAdmin,
    /** Admin + junta (presidente, vice, secretario, tesorero, vocal). */
    esJunta: tieneCargo(sesion, CARGOS_JUNTA),
    /** Admin + presidente/vicepresidente. */
    esPresidencia: tieneCargo(sesion, CARGOS_PRESIDENCIA),
    tieneCargo: (cargos: readonly Cargo[]) => tieneCargo(sesion, cargos),
  };
}
