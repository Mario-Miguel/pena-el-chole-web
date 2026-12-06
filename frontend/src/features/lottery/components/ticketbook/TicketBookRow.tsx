import { useState } from "react";
import { CheckCircle2, Edit2, Hash, MoreVertical, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog, StatusBadge } from "@/shared/ui";
import { euros } from "@/shared/lib/format";
import { cn } from "@/lib/utils";
import { Deliveries, TicketBooks } from "../../api";
import { ticketBookPending, deliveryRecord } from "../../logic";
import type { Lottery, TicketBook } from "../../types";
import { DeliveryBadge } from "../StatusBadges";
import { ReturnDialog } from "./ReturnDialog";
import { NumbersDialog } from "./NumbersDialog";
import { SoldDialog } from "./SoldDialog";
import { notifyError } from "@/shared/lib/toasts";

interface TicketBookRowProps {
  talonario: TicketBook;
  loteria: Lottery;
  precio: number;
  puedeEditar: boolean;
  /** Talonarios de la misma lotería (para renumerar). */
  talLoteria: readonly TicketBook[];
}

type Dialogo = "vendidas" | "numeros" | "devolucion" | "borrar" | null;

/** Un talonario dentro del grupo de su titular, con sus acciones de gestión. */
export function TicketBookRow({ talonario: t, loteria, precio, puedeEditar, talLoteria }: TicketBookRowProps) {
  const [dialogo, setDialogo] = useState<Dialogo>(null);
  const actualizar = TicketBooks.useUpdate();
  const borrar = TicketBooks.useDelete();
  const crearEntrega = Deliveries.useCreate();
  const devueltas = t.cantidad_devuelta || 0;
  const pendientes = ticketBookPending(t);
  const cerrar = (abierto: boolean) => { if (!abierto) setDialogo(null); };

  const alternarEntregado = async () => {
    const entregado = !t.entregado;
    try {
      await actualizar.mutateAsync({ id: t.id, changes: { entregado } });
    } catch (err) {
      notifyError(err);
      return;
    }
    if (entregado) {
      // Copia en el historial de entregas (si falla, no se deshace la entrega)
      crearEntrega.mutateAsync(deliveryRecord(t, loteria)).catch(() => {});
    }
  };

  const eliminar = async () => {
    try {
      await borrar.mutateAsync(t.id);
      setDialogo(null);
    } catch (err) {
      notifyError(err, "No se pudo eliminar");
    }
  };

  return (
    <div className="flex flex-col gap-2 border-b border-border py-3 last:border-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
          <span className="truncate">{t.integrante_nombre}</span>
          {t.externo && <StatusBadge tone="info">Externo</StatusBadge>}
        </p>
        {t.externo && t.contacto && <p className="truncate text-xs text-muted-foreground">{t.contacto}</p>}
        <p className="text-xs text-muted-foreground">
          Nº {t.numeros_inicio} – {t.numeros_fin} · {t.cantidad_asignada} asignadas{devueltas > 0 ? ` · ${devueltas} devueltas` : ""}
        </p>
      </div>

      <div className="flex items-center justify-between gap-2 sm:justify-end">
        <div className="text-left sm:text-right">
          <p className="text-sm font-bold tabular-nums text-foreground">{t.cantidad_vendida || 0}/{t.cantidad_asignada}</p>
          <p className="text-[11px] text-muted-foreground">{euros((t.cantidad_vendida || 0) * precio)} recaudado</p>
        </div>
        <div className="flex items-center gap-1">
          <DeliveryBadge entregado={t.entregado} devuelto={t.devuelto} pendientes={pendientes} />
          {puedeEditar && (
            <>
              <Button variant="ghost" size="icon" onClick={() => setDialogo("vendidas")} aria-label="Editar vendidas" title="Editar vendidas">
                <Edit2 />
              </Button>
              <Button variant="ghost" size="icon" onClick={alternarEntregado} disabled={actualizar.isPending}
                className={cn(t.entregado ? "text-success" : "text-muted-foreground")}
                aria-label={t.entregado ? "Marcar como no entregado" : "Marcar como entregado"}
                title={t.entregado ? "Marcar como no entregado" : "Marcar como entregado"}>
                <CheckCircle2 />
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Más acciones"><MoreVertical /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => setDialogo("numeros")}><Hash /> Editar números</DropdownMenuItem>
                  {pendientes > 0 && (
                    <DropdownMenuItem onSelect={() => setDialogo("devolucion")}><RotateCcw /> Registrar devolución</DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => setDialogo("borrar")} className="text-destructive focus:text-destructive">
                    <Trash2 /> Eliminar
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          )}
        </div>
      </div>

      {dialogo === "vendidas" && <SoldDialog abierto onCambiar={cerrar} talonario={t} loteria={loteria} precio={precio} />}
      {dialogo === "numeros" && <NumbersDialog abierto onCambiar={cerrar} talonario={t} talLoteria={talLoteria} />}
      {dialogo === "devolucion" && <ReturnDialog abierto onCambiar={cerrar} talonario={t} />}
      <ConfirmDialog
        open={dialogo === "borrar"}
        message={`¿Eliminar el talonario de "${t.integrante_nombre}"?`}
        confirmText="Eliminar"
        onConfirm={eliminar}
        onCancel={() => setDialogo(null)}
      />
    </div>
  );
}
