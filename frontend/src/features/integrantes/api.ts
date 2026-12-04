// Entidades de la funcionalidad Integrantes.
//
// `Integrantes` es la FUENTE DE VERDAD para leer y escribir integrantes desde
// cualquier funcionalidad:
//
//   import { Integrantes } from "@/features/integrantes/api";
//   const { data: integrantes = [] } = Integrantes.useLista({ sort: "nombre" });
//   const actualizar = Integrantes.useActualizar();
//   await actualizar.mutateAsync({ id, cambios: { fecha_nacimiento: "1990-05-01" } });
//
// Reglas del backend (backend/API.md):
// - Un `Integrante` con cuotas, consumos o pagos de cerveza no se puede
//   borrar: responde 409 con `{ message }`.
// - `SesionUsuario`: leer, cualquiera autenticado; escribir, admins
//   (esAdmin, presidente, vicepresidente) o el propio usuario, y este solo su
//   `contrasena` y `avatar_url`. `contrasena` es de solo escritura.

import { definirEntidad } from "@/api/entidades";
import type { Integrante, Mascota, SesionUsuario } from "./tipos";

/** Miembros de la peña (`/api/entities/Integrante`). */
export const Integrantes = definirEntidad<Integrante>("Integrante");

/**
 * Cuentas de acceso (`/api/entities/SesionUsuario`). Para escribir
 * `contrasena` usa `SesionesUsuario.cliente.update/create` con
 * `DatosSesionUsuario`; las mutaciones tipadas no la incluyen a propósito.
 */
export const SesionesUsuario = definirEntidad<SesionUsuario>("SesionUsuario");

/** Mascotas (`/api/entities/Mascota`). El backend aún no la implementa. */
export const Mascotas = definirEntidad<Mascota>("Mascota");
