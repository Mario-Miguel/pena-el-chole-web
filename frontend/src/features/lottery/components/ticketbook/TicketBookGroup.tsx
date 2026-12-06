import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { ProgressBar, Stepper, ConfirmDialog, StatusBadge } from "@/shared/ui";
import { euros } from "@/shared/lib/format";
import { cn } from "@/lib/utils";
import { TicketBooks } from "../../api";
import { groupSummary, nextTicketBookOfHolder, lastTicketBookOfHolder } from "../../logic";
import type { HolderGroup, Lottery, TicketBook } from "../../types";
import { DeliveryBadge } from "../StatusBadges";
import { TicketBookRow } from "./TicketBookRow";
import { notifyError } from "@/shared/lib/toasts";

interface TicketBookGroupProps {
  grupo: HolderGroup;
  loteria: Lottery;
  precio: number;
  puedeEditar: boolean;
  /** Talonarios de la lotería (todos, no solo los del grupo). */
  talLoteria: readonly TicketBook[];
  /** true/false fuerza expandir/contraer; null deja a cada grupo como esté. */
  expandirTodos: boolean | null;
}

/** Talonarios de un titular (socio o externo): resumen, ± talonarios y detalle desplegable. */
export function TicketBookGroup({ grupo, loteria, precio, puedeEditar, talLoteria, expandirTodos }: TicketBookGroupProps) {
  const { nombre, talonarios } = grupo;
  const [expandido, setExpandido] = useState(talonarios.length === 1);
  const [aQuitar, setAQuitar] = useState<TicketBook | null>(null);
  const crear = TicketBooks.useCreate();
  const borrar = TicketBooks.useDelete();
  const r = groupSummary(talonarios, precio);
  const modelo = talonarios[0];

  useEffect(() => {
    if (expandirTodos !== null) setExpandido(expandirTodos);
  }, [expandirTodos]);

  const cambiarNumero = async (n: number) => {
    if (n > talonarios.length) {
      try { await crear.mutateAsync(nextTicketBookOfHolder(modelo, talLoteria)); } catch (err) { notifyError(err); }
    } else {
      setAQuitar(lastTicketBookOfHolder(modelo, talLoteria));
    }
  };

  const quitar = async () => {
    if (!aQuitar) return;
    try {
      await borrar.mutateAsync(aQuitar.id);
      setAQuitar(null);
    } catch (err) {
      notifyError(err, "No se pudo eliminar");
    }
  };

  return (
    <div className="border-b border-border last:border-0">
      <div className="flex flex-wrap items-center justify-between gap-2 py-3">
        <button type="button" onClick={() => setExpandido(e => !e)} aria-expanded={expandido}
          className="flex min-h-10 min-w-0 flex-1 items-center gap-2 text-left">
          <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2",
            expandido ? "border-primary bg-primary text-primary-foreground" : "border-input text-muted-foreground")}>
            {expandido ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </span>
          <span className="min-w-0">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <span className="truncate">{nombre}</span>
              {modelo.externo && <StatusBadge tone="info">Externo</StatusBadge>}
            </span>
            <span className="block text-xs text-muted-foreground">
              {talonarios.length} talonario{talonarios.length !== 1 ? "s" : ""} ({r.asignado} papeletas)
            </span>
          </span>
        </button>
        <div className="flex shrink-0 items-center gap-3">
          {puedeEditar && (
            <Stepper value={talonarios.length} onChange={cambiarNumero} min={0} label={`Talonarios de ${nombre}`}
              className={cn((crear.isPending || borrar.isPending) && "pointer-events-none opacity-50")} />
          )}
          <div className="text-right">
            <p className="text-sm font-black tabular-nums text-brand">{r.vendido}/{r.asignado}</p>
            <p className="text-[11px] text-muted-foreground">{euros(r.recaudado)} · {r.pct}%</p>
          </div>
          <DeliveryBadge entregado={r.todoEntregado} pendientes={r.pendientes} />
        </div>
      </div>
      <ProgressBar pct={r.pct} height="thin" className="mx-2 mb-2" />
      {expandido && (
        <div className="ml-3 border-l-2 border-primary/10 pl-3 sm:ml-7">
          {talonarios.map(t => (
            <TicketBookRow key={t.id} talonario={t} loteria={loteria} precio={precio} puedeEditar={puedeEditar} talLoteria={talLoteria} />
          ))}
        </div>
      )}
      <ConfirmDialog
        open={!!aQuitar}
        message={`¿Eliminar el último talonario de "${aQuitar?.integrante_nombre}"?`}
        confirmText="Eliminar"
        onConfirm={quitar}
        onCancel={() => setAQuitar(null)}
      />
    </div>
  );
}
