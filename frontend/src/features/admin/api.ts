// Entidades del Panel Admin.
//
// ChatGrupo, ChatMensaje y Notificacion aún no tienen funcionalidad migrada
// que sea su dueña: se definen aquí hasta que la tengan (comparten caché con
// cualquier otra definición porque la clave es el nombre de la entidad).

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { defineEntity, entityKeys } from "@/api/entities";
import { UserSessions } from "@/features/members/api";
import type { AdminLog, AdminNotification, AppFeedback, ChatGroup, ChatMessage, TrashItem } from "./types";

export const AdminLogs = defineEntity<AdminLog>("AdminLog");
export const TrashItems = defineEntity<TrashItem>("Papelera");
export const Feedbacks = defineEntity<AppFeedback>("FeedbackApp");
export const ChatGroups = defineEntity<ChatGroup>("ChatGrupo");
export const ChatMessages = defineEntity<ChatMessage>("ChatMensaje");
export const AdminNotifications = defineEntity<AdminNotification>("Notificacion");

/**
 * Mutación sobre las cuentas de acceso que no cabe en las tipadas de
 * `UserSessions` (escribir `contrasena`, desvincular Google…). Al terminar
 * invalida las consultas de SesionUsuario.
 */
export function useAccountMutation<V>(fn: (variables: V) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation<unknown, Error, V>({
    mutationFn: fn,
    onSuccess: () => qc.invalidateQueries({ queryKey: entityKeys.all(UserSessions.nombre) }),
  });
}
