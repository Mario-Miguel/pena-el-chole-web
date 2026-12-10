// Tipos del Panel Admin. Campos en español, como en la API (backend/API.md).
// Las cuentas de acceso (`UserSession`) e integrantes (`Member`) vienen de
// `@/features/members/types`; AppConfig, de `@/api/config`.

import type { EntityBase } from "@/api/client";

/** Acción registrada en el log de administración (`/api/entities/AdminLog`). */
export interface AdminLog extends EntityBase {
  accion: "crear" | "editar" | "eliminar" | (string & {});
  entidad: string;
  descripcion: string;
  autor_nombre: string;
}

/** Registro borrado que se puede restaurar (`/api/entities/Papelera`). */
export interface TrashItem extends EntityBase {
  /** Nombre de la entidad original (`"Tarea"`, `"ItemCompra"`…). */
  entidad: string;
  descripcion: string;
  eliminado_por: string;
  /** El registro original serializado como JSON. */
  datos_json: string;
}

export type FeedbackType = "error" | "sugerencia" | "mejora" | "otro";

/** Mensaje enviado desde la app (`/api/entities/FeedbackApp`). */
export interface AppFeedback extends EntityBase {
  tipo: FeedbackType | (string & {});
  mensaje: string;
  autor_nombre?: string | null;
  leido?: boolean;
}

/** Grupo de chat (`/api/entities/ChatGrupo`). */
export interface ChatGroup extends EntityBase {
  nombre: string;
  descripcion?: string | null;
  es_general?: boolean;
  es_bot?: boolean;
  es_privado?: boolean;
}

/** Mensaje de chat (`/api/entities/ChatMensaje`). Aquí solo hace falta el grupo. */
export interface ChatMessage extends EntityBase {
  grupo_id: string;
}

/** Notificación enviada a los integrantes (`/api/entities/Notificacion`). */
export interface AdminNotification extends EntityBase {
  titulo: string;
  tipo: string;
  /** Ids de los integrantes que la han leído. */
  leida_por?: string[] | null;
}
