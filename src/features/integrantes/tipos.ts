// Tipos de la funcionalidad Integrantes: miembros de la peña, sus cuentas de
// acceso y sus mascotas. Los campos van en español y snake_case, igual que en
// la API (contrato en backend/API.md; DTO en backend/.../member, account, pet).
//
// `Integrante` es la FUENTE DE VERDAD para el resto de funcionalidades: si
// necesitas el tipo, impórtalo de aquí (`@/features/integrantes/tipos`).

import type { EntidadBase } from "@/api/client";

// ── Integrante (backend: paquete `member`, tabla `member`) ──────────────────

/** Categorías de integrante. Las conocidas; el backend acepta cualquier texto. */
export type CategoriaIntegrante =
  | "cargos"
  | "socios"
  | "contribuyentes"
  | "socios_honorificos"
  | "patitas"
  | (string & {});

/** Cargos de la junta. Solo tienen sentido si `categoria === "cargos"`. */
export type CargoIntegrante =
  | "presidente"
  | "vicepresidente"
  | "secretario"
  | "tesorero"
  | "vocal"
  | (string & {});

/**
 * Miembro de la peña (`/api/entities/Integrante`).
 *
 * Campos que guarda el backend (MemberRequest/MemberResponse):
 * `nombre` (obligatorio), `categoria`, `cargo`, `fecha_nacimiento`.
 * El resto son restos de Base44: el frontend los sigue leyendo (o enviando)
 * pero el backend los ignora y no los devuelve.
 */
export interface Integrante extends EntidadBase {
  /** Nombre visible. Obligatorio y no vacío. */
  nombre: string;
  /** Grupo al que pertenece (cargos, socios, contribuyentes...). */
  categoria?: CategoriaIntegrante | null;
  /** Cargo de la junta; `null` fuera de la categoría `cargos`. */
  cargo?: CargoIntegrante | null;
  /** Día de nacimiento `"YYYY-MM-DD"` (año `0000` = año desconocido). */
  fecha_nacimiento?: string | null;
  /**
   * @deprecated No existe en el backend: las cervezas se calculan con
   * `ConsumoCerveza` y `CervezaPago`. Se sigue enviando `0` al crear.
   */
  cervezas?: number;
  /** @deprecated No existe en el backend (resto de Base44). */
  telefono?: string | null;
  /** @deprecated No existe en el backend (resto de Base44). */
  email?: string | null;
}

// ── SesionUsuario (backend: paquete `account`, tabla `user_account`) ────────

/**
 * Cuenta de acceso de un integrante (`/api/entities/SesionUsuario`), tal como
 * la devuelve el backend. La contraseña NUNCA viene: es de solo escritura.
 */
export interface SesionUsuario extends EntidadBase {
  /** Id del `Integrante` dueño de la cuenta. */
  integrante_id: string;
  /** Nombre de usuario para entrar (sin distinguir mayúsculas). */
  usuario: string;
  /** Cuenta desactivada: no puede iniciar sesión. */
  disabled: boolean;
  /** Foto de perfil (URL de un archivo subido). */
  avatar_url?: string | null;
}

/**
 * Datos para crear o cambiar una cuenta. `contrasena` solo se envía: el
 * backend guarda su hash y no la devuelve nunca. No construyas UI que la lea.
 */
export interface DatosSesionUsuario {
  integrante_id?: string;
  usuario?: string;
  contrasena?: string;
  disabled?: boolean;
  avatar_url?: string | null;
}

// ── Mascota (backend: paquete `pet`, aún sin implementar) ───────────────────

export type EspecieMascota = "perro" | "gato" | "conejo" | "pajaro" | "reptil" | "otro" | (string & {});

/** Mascota de un integrante (`/api/entities/Mascota`). Solo se crea y se borra. */
export interface Mascota extends EntidadBase {
  nombre: string;
  especie: EspecieMascota;
  raza: string;
  /** Id del `Integrante` dueño, o `null` si no tiene. */
  duenio_id: string | null;
  /** Nombre del dueño copiado al crear ("" si no tiene). */
  duenio_nombre: string;
  descripcion: string;
  /** URL de la foto ("" si no tiene). */
  foto_url: string;
}
