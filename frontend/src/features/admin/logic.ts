// Cálculos puros del Panel Admin.

import type { Tone } from "@/shared/ui";
import type { UserSession } from "@/features/members/types";
import type { AdminLog, FeedbackType, TrashItem } from "./types";

/** Contraseña temporal de 6 caracteres (mayúsculas y dígitos, sin 0/O/1/I). */
export function generatePassword(longitud = 6): string {
  const alfabeto = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(longitud));
  return Array.from(bytes, b => alfabeto[b % alfabeto.length]).join("");
}

/** ¿Otro integrante usa ya ese nombre de usuario? (sin distinguir mayúsculas) */
export function isUsernameTaken(cuentas: UserSession[], usuario: string, integranteId: string): boolean {
  const buscado = usuario.trim().toLowerCase();
  return cuentas.some(c => c.integrante_id !== integranteId && c.usuario?.toLowerCase() === buscado);
}

/** Elementos de la papelera agrupados por entidad, en orden de aparición. */
export function groupTrashByEntity(items: TrashItem[]): [string, TrashItem[]][] {
  const grupos = new Map<string, TrashItem[]>();
  for (const item of items) {
    const lista = grupos.get(item.entidad) ?? [];
    lista.push(item);
    grupos.set(item.entidad, lista);
  }
  return [...grupos.entries()];
}

/** Datos de un elemento de la papelera listos para volver a crearlo. */
export function restorableData(item: TrashItem): Record<string, unknown> {
  const datos = JSON.parse(item.datos_json) as Record<string, unknown>;
  const { id: _id, created_date: _c, updated_date: _u, created_by: _b, created_by_id: _bi, ...resto } = datos;
  return resto;
}

interface TrashSection { emoji: string; label: string; tone: Tone }

const TRASH_SECTIONS: Record<string, TrashSection> = {
  ItemCompra:      { emoji: "🛒", label: "Compras",         tone: "success" },
  Notificacion:    { emoji: "🔔", label: "Notificaciones",  tone: "brand" },
  Votacion:        { emoji: "🗳️", label: "Votaciones",      tone: "warning" },
  Integrante:      { emoji: "👤", label: "Integrantes",     tone: "info" },
  ChatGrupo:       { emoji: "💬", label: "Grupos de Chat",  tone: "info" },
  ChatMensaje:     { emoji: "✉️", label: "Mensajes",        tone: "info" },
  Tarea:           { emoji: "✅", label: "Tareas",          tone: "success" },
  MediaItem:       { emoji: "🖼️", label: "Imágenes/Vídeos", tone: "brand" },
  Carpeta:         { emoji: "📁", label: "Carpetas",        tone: "warning" },
  DeudaProveedor:  { emoji: "💸", label: "Deudas",          tone: "danger" },
  PagoRegistrado:  { emoji: "💰", label: "Pagos",           tone: "success" },
  DiaCalendario:   { emoji: "📅", label: "Calendario",      tone: "info" },
  PlazoCalendario: { emoji: "📆", label: "Plazos",          tone: "info" },
  ItemAlmacen:     { emoji: "📦", label: "Almacén",         tone: "warning" },
  Sugerencia:      { emoji: "💡", label: "Sugerencias",     tone: "success" },
  NotaPersonal:    { emoji: "📝", label: "Notas",           tone: "neutral" },
  ObraDocumento:   { emoji: "📐", label: "Documentos Obra", tone: "neutral" },
};

/** Etiqueta, emoji y tono de la cabecera de una entidad en la papelera. */
export function trashSection(entidad: string): TrashSection {
  return TRASH_SECTIONS[entidad] ?? { emoji: "🗂️", label: entidad, tone: "neutral" };
}

export function logActionTone(accion: AdminLog["accion"]): Tone {
  return accion === "crear" ? "success" : accion === "eliminar" ? "danger" : "warning";
}

const FEEDBACK_TONES: Record<FeedbackType, Tone> = {
  error: "danger", sugerencia: "info", mejora: "warning", otro: "neutral",
};

export function feedbackTone(tipo: string): Tone {
  return FEEDBACK_TONES[tipo as FeedbackType] ?? "neutral";
}
