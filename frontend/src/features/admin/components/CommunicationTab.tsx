import { useState } from "react";
import { Bell, MessageSquare, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/app/auth/AuthContext";
import { EmptyState, LoadError, Loading, SegmentedControl } from "@/shared/ui";
import { notifyFailure } from "@/shared/lib/toasts";
import { logAction } from "@/lib/auditLog";
import NotificationSettings from "@/components/admin/NotificationSettings";
import { cn } from "@/lib/utils";
import { AdminNotifications, ChatGroups, ChatMessages } from "../api";
import type { AdminNotification, ChatGroup } from "../types";
import { useConfirm } from "../useConfirm";

type Vista = "grupos" | "notifs" | "config_notif";

const VISTAS = [
  { value: "grupos", label: "Grupos de chat" },
  { value: "notifs", label: "Notificaciones" },
  { value: "config_notif", label: "Config. canales" },
] as const;

/** Grupos de chat, notificaciones enviadas y configuración de canales. */
export function CommunicationTab() {
  const [vista, setVista] = useState<Vista>("grupos");
  return (
    <div className="space-y-4">
      <SegmentedControl options={VISTAS} value={vista} onChange={setVista} fullWidth />
      {vista === "grupos" && <ChatGroupsList />}
      {vista === "notifs" && <NotificationsList />}
      {vista === "config_notif" && <NotificationSettings />}
    </div>
  );
}

function ChatGroupsList() {
  const { sesion } = useAuth();
  const { data: grupos = [], isLoading, isError, error, refetch } = ChatGroups.useList();
  const borrarGrupo = ChatGroups.useDelete();
  const borrarMensajes = ChatMessages.useDeleteMany();
  const { confirm, dialog } = useConfirm();

  const vaciar = async (grupo: ChatGroup) => {
    try {
      const mensajes = await ChatMessages.client.filter({ grupo_id: grupo.id });
      if (mensajes.length) await borrarMensajes.mutateAsync(mensajes.map(m => m.id));
      return mensajes.length;
    } catch (e) {
      notifyFailure(e, "No se pudieron borrar los mensajes");
      return null;
    }
  };

  const vaciarMensajes = async (grupo: ChatGroup) => {
    const n = await vaciar(grupo);
    if (n == null) return;
    await logAction({ accion: "eliminar", entidad: "ChatMensaje", descripcion: `Mensajes borrados: ${grupo.nombre} (${n})`, autorNombre: sesion?.nombre });
    toast.success("Mensajes eliminados");
  };

  const eliminarGrupo = async (grupo: ChatGroup) => {
    if (await vaciar(grupo) == null) return;
    try {
      await borrarGrupo.mutateAsync(grupo.id);
      await logAction({ accion: "eliminar", entidad: "ChatGrupo", descripcion: `Grupo eliminado: ${grupo.nombre}`, autorNombre: sesion?.nombre });
    } catch (e) {
      notifyFailure(e, "No se pudo eliminar el grupo");
    }
  };

  if (isLoading) return <Loading />;
  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;

  const visibles = grupos.filter(g => !g.es_bot && !g.es_privado);
  if (!visibles.length) return <EmptyState icon={MessageSquare} title="No hay grupos de chat" />;

  return (
    <div className="space-y-2">
      {visibles.map(g => (
        <div key={g.id} className="card flex items-center gap-3 px-3 py-2.5">
          <div className={cn("icon-box h-9 w-9", g.es_general && "bg-primary text-primary-foreground")}>
            <MessageSquare className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="card-title truncate">{g.nombre}</p>
            {g.descripcion && <p className="hint truncate">{g.descripcion}</p>}
          </div>
          <div className="flex shrink-0 gap-1">
            <button type="button" title="Vaciar mensajes" aria-label="Vaciar mensajes" className="action text-warning"
              onClick={() => confirm({
                message: `¿Borrar todos los mensajes de "${g.nombre}"?`,
                confirmText: "Vaciar",
                run: () => vaciarMensajes(g),
              })}>
              <RefreshCw />
            </button>
            {!g.es_general && (
              <button type="button" title="Eliminar grupo" aria-label="Eliminar grupo" className="action action-danger"
                onClick={() => confirm({ message: `¿Eliminar "${g.nombre}" y sus mensajes?`, run: () => eliminarGrupo(g) })}>
                <Trash2 />
              </button>
            )}
          </div>
        </div>
      ))}
      {dialog}
    </div>
  );
}

function NotificationsList() {
  const { sesion } = useAuth();
  const { data: notifs = [], isLoading, isError, error, refetch } = AdminNotifications.useList({ sort: "-created_date" });
  const borrar = AdminNotifications.useDelete();

  const eliminar = async (n: AdminNotification) => {
    try {
      await borrar.mutateAsync(n.id);
      await logAction({ accion: "eliminar", entidad: "Notificacion", descripcion: `Notificación eliminada: "${n.titulo}"`, autorNombre: sesion?.nombre });
    } catch (e) {
      notifyFailure(e, "No se pudo eliminar la notificación");
    }
  };

  if (isLoading) return <Loading />;
  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;
  if (!notifs.length) return <EmptyState icon={Bell} title="No hay notificaciones" />;

  return (
    <div className="space-y-2">
      {notifs.map(n => (
        <div key={n.id} className="card flex items-center gap-3 px-3 py-2.5">
          <Bell className="h-4 w-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0 flex-1">
            <p className="card-title truncate">{n.titulo}</p>
            <p className="hint">{n.tipo} · {(n.leida_por ?? []).length} leídas</p>
          </div>
          <button type="button" title="Eliminar" aria-label="Eliminar notificación" className="action action-danger"
            onClick={() => void eliminar(n)}>
            <Trash2 />
          </button>
        </div>
      ))}
    </div>
  );
}
