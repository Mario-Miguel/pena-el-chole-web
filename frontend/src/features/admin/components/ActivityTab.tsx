import { useState } from "react";
import { Activity, Check, MessageCircle, Trash2 } from "lucide-react";
import { EmptyState, LoadError, Loading, SegmentedControl, StatusBadge } from "@/shared/ui";
import { dateTime } from "@/shared/lib/format";
import { notifyFailure } from "@/shared/lib/toasts";
import AuditHistory from "@/components/admin/AuditHistory";
import AuditPanel from "@/components/admin/AuditPanel";
import { cn } from "@/lib/utils";
import { AdminLogs, Feedbacks } from "../api";
import { feedbackTone, logActionTone } from "../logic";
import { useConfirm } from "../useConfirm";

type Vista = "log" | "historial" | "auditoria" | "feedback";

/** Log de acciones, historial, auditoría y feedback de los usuarios. */
export function ActivityTab() {
  const [vista, setVista] = useState<Vista>("log");
  const { data: feedbacks = [] } = Feedbacks.useList({ sort: "-created_date" });
  const sinLeer = feedbacks.filter(f => !f.leido).length;

  const vistas = [
    { value: "log", label: "Log" },
    { value: "historial", label: "Historial" },
    { value: "auditoria", label: "Auditoría" },
    { value: "feedback", label: sinLeer ? `Feedback (${sinLeer})` : "Feedback" },
  ] as const;

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto scrollbar-hide">
        <SegmentedControl options={vistas} value={vista} onChange={setVista} fullWidth className="min-w-max" />
      </div>
      {vista === "log" && <AdminLogList />}
      {vista === "historial" && <AuditHistory />}
      {vista === "auditoria" && <AuditPanel />}
      {vista === "feedback" && <FeedbackList />}
    </div>
  );
}

function AdminLogList() {
  const { data: logs = [], isLoading, isError, error, refetch } = AdminLogs.useList({ sort: "-created_date", limit: 100 });
  const borrar = AdminLogs.useDeleteMany();
  const { confirm, dialog } = useConfirm();

  const vaciar = async () => {
    try {
      await borrar.mutateAsync(logs.map(l => l.id));
    } catch (e) {
      notifyFailure(e, "No se pudo vaciar el log");
    }
  };

  if (isLoading) return <Loading />;
  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="hint">Últimas 100 acciones</p>
        {logs.length > 0 && (
          <button type="button" className="link text-xs text-destructive"
            onClick={() => confirm({ message: "¿Vaciar el log?", confirmText: "Vaciar", run: vaciar })}>
            Vaciar
          </button>
        )}
      </div>
      {!logs.length && <EmptyState icon={Activity} title="Sin actividad registrada" />}
      {logs.map(log => (
        <div key={log.id} className="card flex items-start gap-2 px-3 py-2.5">
          <StatusBadge tone={logActionTone(log.accion)} className="mt-0.5 shrink-0">{log.accion}</StatusBadge>
          <div className="min-w-0 flex-1">
            <p className="body-text">{log.descripcion}</p>
            <p className="hint">{log.autor_nombre} · {log.entidad} · {dateTime(log.created_date)}</p>
          </div>
        </div>
      ))}
      {dialog}
    </div>
  );
}

function FeedbackList() {
  const { data: feedbacks = [], isLoading, isError, error, refetch } = Feedbacks.useList({ sort: "-created_date" });
  const actualizar = Feedbacks.useUpdate();
  const borrar = Feedbacks.useDelete();
  const borrarTodos = Feedbacks.useDeleteMany();
  const { confirm, dialog } = useConfirm();

  const intentar = async (accion: () => Promise<unknown>, error: string) => {
    try { await accion(); } catch (e) { notifyFailure(e, error); }
  };

  if (isLoading) return <Loading />;
  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="hint">{feedbacks.length} mensaje(s)</p>
        {feedbacks.length > 0 && (
          <button type="button" className="link text-xs text-destructive"
            onClick={() => confirm({
              message: "¿Borrar todos los mensajes?",
              confirmText: "Borrar todos",
              run: () => intentar(() => borrarTodos.mutateAsync(feedbacks.map(f => f.id)), "No se pudieron borrar"),
            })}>
            Borrar todos
          </button>
        )}
      </div>
      {!feedbacks.length && <EmptyState icon={MessageCircle} title="No hay mensajes" />}
      {feedbacks.map(fb => (
        <div key={fb.id} className={cn("card p-3", fb.leido ? "opacity-70" : "border-primary/30")}>
          <div className="mb-1.5 flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <StatusBadge tone={feedbackTone(fb.tipo)}>{fb.tipo}</StatusBadge>
              <span className="hint truncate">{fb.autor_nombre || "Anónimo"}</span>
            </div>
            <div className="flex shrink-0 gap-1">
              {!fb.leido && (
                <button type="button" title="Marcar leído" aria-label="Marcar leído" className="action hover:text-success"
                  onClick={() => void intentar(() => actualizar.mutateAsync({ id: fb.id, changes: { leido: true } }), "No se pudo marcar como leído")}>
                  <Check />
                </button>
              )}
              <button type="button" title="Eliminar" aria-label="Eliminar mensaje" className="action action-danger"
                onClick={() => void intentar(() => borrar.mutateAsync(fb.id), "No se pudo eliminar")}>
                <Trash2 />
              </button>
            </div>
          </div>
          <p className="body-text">{fb.mensaje}</p>
          <p className="hint mt-1">{dateTime(fb.created_date)}</p>
        </div>
      ))}
      {dialog}
    </div>
  );
}
