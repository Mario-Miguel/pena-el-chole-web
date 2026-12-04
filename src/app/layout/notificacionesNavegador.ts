// Notificaciones del sistema (Notification API) cuando se crean tareas,
// votaciones, actas o actividades, si el usuario ya dio permiso.

import { useEffect } from "react";
import { api, type EventoEntidad } from "@/api/client";

type Datos = Record<string, unknown> | undefined;

const AVISOS: Array<{ entidad: string; aviso: (d: Datos) => { titulo: string; cuerpo: string } | null }> = [
  { entidad: "Tarea", aviso: d => (d?.nombre ? { titulo: "📋 Nueva tarea en la peña", cuerpo: String(d.nombre) } : null) },
  { entidad: "Votacion", aviso: d => (d?.tema ? { titulo: "🗳️ Nueva votación", cuerpo: String(d.tema) } : null) },
  { entidad: "ActaReunion", aviso: d => (d?.fecha ? { titulo: "📋 Nueva acta de reunión", cuerpo: `Reunión del ${String(d.fecha)}` } : null) },
  { entidad: "Actividad", aviso: d => (d?.titulo ? { titulo: "🎯 Nueva actividad", cuerpo: String(d.titulo) } : null) },
];

export function useNotificacionesNavegador(conSesion: boolean) {
  useEffect(() => {
    if (!conSesion || typeof Notification === "undefined" || Notification.permission !== "granted") return;
    const bajas = AVISOS.map(({ entidad, aviso }) =>
      api.entities[entidad].subscribe((evento: EventoEntidad) => {
        if (evento.type !== "create") return;
        const a = aviso(evento.data as Datos);
        if (a) new Notification(a.titulo, { body: a.cuerpo });
      }),
    );
    return () => bajas.forEach(baja => baja());
  }, [conSesion]);
}
