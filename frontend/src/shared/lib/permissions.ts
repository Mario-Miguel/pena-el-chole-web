// Permisos derivados de la sesión. Centraliza las listas de cargos que antes
// se repetían en cada página (CARGOS_EDIT, CARGOS_PERMITIDOS...).

import { useAuth } from "@/components/auth/AuthContext";
import type { Session } from "@/api/client";

export type Role = "presidente" | "vicepresidente" | "tesorero" | "secretario" | "vocal" | (string & {});

/** Cargos de la junta: los que gestionan la mayoría de secciones. */
export const BOARD_ROLES: readonly Role[] = ["presidente", "vicepresidente", "secretario", "tesorero", "vocal"];
export const PRESIDENCY_ROLES: readonly Role[] = ["presidente", "vicepresidente"];
/**
 * Quién gestiona el dinero (además del admin): cuotas de todos los integrantes
 * y presupuestos. Igual que FeeService y BudgetService en el backend.
 */
export const FINANCE_ROLES: readonly Role[] = ["presidente", "vicepresidente", "tesorero"];

/** Admin o alguno de los `cargos`. Los usuarios de solo lectura nunca. */
export function hasRole(sesion: Session | null | undefined, cargos: readonly Role[]): boolean {
  if (!sesion || sesion.soloLectura) return false;
  return sesion.esAdmin || (!!sesion.cargo && cargos.includes(sesion.cargo));
}

export function usePermissions() {
  const { sesion } = useAuth();
  return {
    sesion,
    integranteId: sesion?.integranteId ?? null,
    esAdmin: !!sesion?.esAdmin,
    /** Admin + junta (presidente, vice, secretario, tesorero, vocal). */
    esJunta: hasRole(sesion, BOARD_ROLES),
    /** Admin + presidente/vicepresidente. */
    esPresidencia: hasRole(sesion, PRESIDENCY_ROLES),
    tieneCargo: (cargos: readonly Role[]) => hasRole(sesion, cargos),
  };
}
