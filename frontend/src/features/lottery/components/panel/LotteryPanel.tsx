import { useState } from "react";
import { Calendar, ChevronDown, ChevronUp, Edit2, Lock, LockOpen, Plus, Ticket, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/shared/ui";
import { euros, shortDate } from "@/shared/lib/format";
import { cn } from "@/lib/utils";
import { Lotteries } from "../../api";
import { isExpired, slipPrice, sum } from "../../logic";
import type { Lottery, TicketBook } from "../../types";
import { AssignDialog } from "../assign/AssignDialog";
import { LotteryStatusBadge } from "../StatusBadges";
import { TicketBookList } from "./TicketBookList";
import { PanelSummary } from "./PanelSummary";
import type { Member } from "@/features/members/types";
import { notifyError } from "@/shared/lib/toasts";

interface LotteryPanelProps {
  loteria: Lottery;
  /** Todos los talonarios de esta lotería. */
  talonarios: TicketBook[];
  /** Los que se listan (filtrados por la búsqueda). */
  visibles: TicketBook[];
  integrantes: readonly Member[];
  puedeEditar: boolean;
  abiertoAlInicio?: boolean;
  onEditar: (loteria: Lottery) => void;
  onEliminar: (loteria: Lottery) => void;
}

/** Tarjeta desplegable de una campaña en la pestaña Gestión. */
export function LotteryPanel({ loteria, talonarios, visibles, integrantes, puedeEditar, abiertoAlInicio = false, onEditar, onEliminar }: LotteryPanelProps) {
  const [abierto, setAbierto] = useState(abiertoAlInicio);
  const [asignando, setAsignando] = useState(false);
  const actualizar = Lotteries.useUpdate();
  const asignadas = sum(talonarios, "cantidad_asignada");
  const vendidas = sum(talonarios, "cantidad_vendida");
  const limite = loteria.total_papeletas || 0;
  const sobrepasado = limite > 0 && asignadas > limite;
  const vencida = isExpired(loteria);
  const activa = loteria.estado === "activa";

  const alternarEstado = async () => {
    try {
      await actualizar.mutateAsync({ id: loteria.id, changes: { estado: activa ? "cerrada" : "activa" } });
    } catch (err) {
      notifyError(err);
    }
  };

  return (
    <section className={cn("overflow-hidden rounded-2xl border bg-card shadow-sm", sobrepasado ? "border-destructive/40" : "border-border")}>
      <button type="button" onClick={() => setAbierto(o => !o)} aria-expanded={abierto}
        className="flex w-full items-center justify-between gap-2 px-4 py-4 text-left transition-colors hover:bg-muted/50">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-brand">
            <Ticket className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-foreground">{loteria.nombre}</p>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-xs text-muted-foreground">{euros(loteria.precio_participacion)}/papeleta</span>
              {loteria.numero_que_se_juega && <StatusBadge tone="brand">🎫 Nº {loteria.numero_que_se_juega}</StatusBadge>}
              {loteria.fecha_limite && (
                <span className={cn("flex items-center gap-0.5 text-xs", vencida ? "text-destructive" : "text-warning")}>
                  <Calendar className="h-3 w-3" />
                  {shortDate(loteria.fecha_limite)}{vencida && " (vencida)"}
                </span>
              )}
              <LotteryStatusBadge estado={loteria.estado} />
              {sobrepasado && <StatusBadge tone="danger">⚠ Sobreasignado</StatusBadge>}
            </div>
            <p className="mt-1 text-xs text-muted-foreground sm:hidden">
              <strong className="text-brand">{euros(vendidas * slipPrice(loteria))}</strong> · {vendidas}/{asignadas} vendidas
            </p>
          </div>
        </div>
        <div className="ml-2 flex shrink-0 items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-black text-brand">{euros(vendidas * slipPrice(loteria))}</p>
            <p className="text-[11px] text-muted-foreground">{vendidas}/{asignadas} vendidas</p>
            {limite > 0 && <p className="text-[11px] text-muted-foreground">{asignadas}/{limite} asignadas</p>}
          </div>
          {abierto ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
        </div>
      </button>

      {abierto && (
        <div className="space-y-4 border-t border-border px-4 pb-5 pt-4">
          <PanelSummary loteria={loteria} asignadas={asignadas} vendidas={vendidas} />
          <TicketBookList loteria={loteria} talonarios={visibles} todos={talonarios} puedeEditar={puedeEditar} />
          {puedeEditar && (
            <div className="flex flex-wrap gap-2 border-t border-border pt-4 [&>*]:flex-1 sm:[&>*]:flex-none">
              <Button onClick={() => setAsignando(true)}><Plus /> Asignar talonarios</Button>
              <Button variant="outline" onClick={() => onEditar(loteria)}><Edit2 /> Editar</Button>
              <Button variant="outline" onClick={alternarEstado} disabled={actualizar.isPending}>
                {activa ? <><Lock /> Cerrar</> : <><LockOpen /> Reabrir</>}
              </Button>
              <Button variant="outline" className="text-destructive hover:text-destructive" onClick={() => onEliminar(loteria)}>
                <Trash2 /> Eliminar
              </Button>
            </div>
          )}
        </div>
      )}

      {puedeEditar && (
        <AssignDialog abierto={asignando} onCambiar={setAsignando} loteria={loteria} talonarios={talonarios} integrantes={integrantes} />
      )}
    </section>
  );
}
