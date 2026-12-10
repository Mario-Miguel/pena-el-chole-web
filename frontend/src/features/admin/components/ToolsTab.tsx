import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { RotateCcw, Trash2 } from "lucide-react";
import { api } from "@/api/client";
import { createPageUrl } from "@/utils";
import { EmptyState, LoadError, Loading, SegmentedControl, toneBg } from "@/shared/ui";
import { formatDate } from "@/shared/lib/format";
import { notifyFailure } from "@/shared/lib/toasts";
import DataManager from "@/components/admin/DataManager";
import AiCreator from "@/components/admin/AiCreator";
import { cn } from "@/lib/utils";
import { TrashItems } from "../api";
import type { TrashItem } from "../types";
import { groupTrashByEntity, restorableData, trashSection } from "../logic";
import { useConfirm } from "../useConfirm";

type Vista = "papelera" | "gestor" | "ia";

/** Papelera, gestor de datos y creador con IA. */
export function ToolsTab() {
  const [vista, setVista] = useState<Vista>("papelera");
  const { data: papelera = [] } = TrashItems.useList({ sort: "-created_date" });

  const vistas = [
    { value: "papelera", label: papelera.length ? `🗑️ Papelera (${papelera.length})` : "🗑️ Papelera" },
    { value: "gestor", label: "💾 Datos" },
    { value: "ia", label: "✨ IA" },
  ] as const;

  return (
    <div className="space-y-4">
      <Link to={createPageUrl("GuiaEstilo")} className="link text-sm">🎨 Guía de estilo de la app →</Link>
      <SegmentedControl options={vistas} value={vista} onChange={setVista} fullWidth />
      {vista === "papelera" && <TrashList />}
      {vista === "gestor" && <DataManager />}
      {vista === "ia" && <AiCreator />}
    </div>
  );
}

function TrashList() {
  const { data: papelera = [], isLoading, isError, error, refetch } = TrashItems.useList({ sort: "-created_date" });
  const borrar = TrashItems.useDelete();
  const vaciar = TrashItems.useDeleteMany();
  const { confirm, dialog } = useConfirm();
  const secciones = useMemo(() => groupTrashByEntity(papelera), [papelera]);

  const restaurar = async (item: TrashItem) => {
    try {
      await api.entities[item.entidad].create(restorableData(item));
      await borrar.mutateAsync(item.id);
    } catch (e) {
      notifyFailure(e, "No se pudo restaurar");
    }
  };

  const intentar = async (accion: () => Promise<unknown>, error: string) => {
    try { await accion(); } catch (e) { notifyFailure(e, error); }
  };

  if (isLoading) return <Loading />;
  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="hint">{papelera.length} elemento(s) en la papelera</p>
        {papelera.length > 0 && (
          <button type="button" className="link text-xs text-destructive"
            onClick={() => confirm({
              message: "¿Vaciar la papelera? No se podrá deshacer.",
              confirmText: "Vaciar",
              run: () => intentar(() => vaciar.mutateAsync(papelera.map(p => p.id)), "No se pudo vaciar la papelera"),
            })}>
            Vaciar
          </button>
        )}
      </div>
      {!papelera.length && <EmptyState icon={Trash2} title="La papelera está vacía" />}

      {secciones.map(([entidad, items]) => {
        const seccion = trashSection(entidad);
        return (
          <div key={entidad}>
            <div className={cn("mb-1.5 mt-3 flex items-center gap-2 rounded-lg px-2.5 py-1 text-xs font-bold", toneBg[seccion.tone])}>
              <span>{seccion.emoji}</span>
              <span>{seccion.label}</span>
              <span className="ml-auto opacity-60">{items.length}</span>
            </div>
            <div className="space-y-1.5">
              {items.map(item => (
                <div key={item.id} className="card flex items-center gap-3 px-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="card-title truncate">{item.descripcion}</p>
                    <p className="hint">Por {item.eliminado_por} · {formatDate(item.created_date)}</p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button type="button" title="Restaurar" aria-label="Restaurar" className="action text-success"
                      onClick={() => void restaurar(item)}>
                      <RotateCcw />
                    </button>
                    <button type="button" title="Eliminar" aria-label="Eliminar definitivamente" className="action action-danger"
                      onClick={() => confirm({
                        message: "¿Eliminar definitivamente?",
                        run: () => intentar(() => borrar.mutateAsync(item.id), "No se pudo eliminar"),
                      })}>
                      <Trash2 />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
      {dialog}
    </div>
  );
}
