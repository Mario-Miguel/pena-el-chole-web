// Entidades de la funcionalidad Integrantes.
//
// `Members` es la FUENTE DE VERDAD para leer y escribir integrantes desde
// cualquier funcionalidad:
//
//   import { Integrantes } from "@/features/members/api";
//   const { data: integrantes = [] } = Members.useList({ sort: "nombre" });
//   const actualizar = Members.useUpdate();
//   await actualizar.mutateAsync({ id, cambios: { fecha_nacimiento: "1990-05-01" } });
//
// Reglas del backend (backend/API.md):
// - Un `Member` con cuotas, consumos o pagos de cerveza no se puede
//   borrar: responde 409 con `{ message }`.
// - `UserSession`: leer, cualquiera autenticado; escribir, admins
//   (esAdmin, presidente, vicepresidente) o el propio usuario, y este solo su
//   `contrasena` y `avatar_url`. `contrasena` es de solo escritura.

import { defineEntity } from "@/api/entities";
import type { Member, Pet, UserSession } from "./types";

/** Miembros de la peña (`/api/entities/Integrante`). */
export const Members = defineEntity<Member>("Integrante");

/**
 * Cuentas de acceso (`/api/entities/SesionUsuario`). Para escribir
 * `contrasena` usa `SesionesUsuario.cliente.update/create` con
 * `UserSessionData`; las mutaciones tipadas no la incluyen a propósito.
 */
export const UserSessions = defineEntity<UserSession>("SesionUsuario");

/** Mascotas (`/api/entities/Mascota`). El backend aún no la implementa. */
export const Pets = defineEntity<Pet>("Mascota");
