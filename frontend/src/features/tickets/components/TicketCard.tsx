import { CheckCircle2, Clock, Folder, Image, Pencil, Receipt, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { euros, formatDate } from "@/shared/lib/format";
import { cn } from "@/lib/utils";
import { ticketAmount } from "../logic";
import type { Ticket } from "../types";
import { TicketBadges } from "./TicketBadges";

interface TicketCardProps {
  ticket: Ticket;
  puedeGestionar: boolean;
  puedeEditar: boolean;
  onVer: () => void;
  onEditar: () => void;
  onCambiarPago: () => void;
}

/** Fila de la lista: miniatura, datos y acciones (pagado / editar) siempre visibles. */
export function TicketCard({ ticket, puedeGestionar, puedeEditar, onVer, onEditar, onCambiarPago }: TicketCardProps) {
  const importe = ticketAmount(ticket);
  const fotos = ticket.fotos ?? [];
  const nItems = (ticket.items ?? []).length;
  return (
    <div className="flex gap-3 px-3 py-3 sm:px-4">
      <button type="button" onClick={onVer} aria-label={`Ver ${ticket.nombre ?? "ticket"}`}
        className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
        {fotos[0]
          ? <img src={fotos[0]} alt="" className="h-full w-full object-cover" />
          : <span className="flex h-full w-full items-center justify-center"><Receipt className="h-6 w-6 text-muted-foreground/50" /></span>}
      </button>

      <button type="button" onClick={onVer} className="min-w-0 flex-1 text-left">
        <div className="flex items-start justify-between gap-2">
          <p className="truncate text-sm font-semibold text-foreground">{ticket.nombre}</p>
          {importe > 0 && <span className="shrink-0 text-sm font-bold tabular-nums text-brand">{euros(importe)}</span>}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <TicketBadges ticket={ticket} />
          {ticket.proveedor && <span className="truncate">· {ticket.proveedor}</span>}
          {ticket.fecha && <span>· {formatDate(ticket.fecha, "d MMM yy")}</span>}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
          {ticket.integrante_nombre && <span className="flex items-center gap-0.5"><User className="h-3 w-3" />{ticket.integrante_nombre}</span>}
          {nItems > 0 && <span>{nItems} prod.</span>}
          {fotos.length > 0 && <span className="flex items-center gap-0.5"><Image className="h-3 w-3" />{fotos.length}</span>}
          {ticket.carpeta && <span className="flex items-center gap-0.5 text-warning"><Folder className="h-3 w-3" />{ticket.carpeta}</span>}
        </div>
      </button>

      <div className="flex shrink-0 flex-col gap-1">
        {puedeGestionar && (
          <Button variant="ghost" size="icon" onClick={onCambiarPago}
            className={cn(ticket.pagado ? "text-success" : "text-muted-foreground")}
            aria-label={ticket.pagado ? "Marcar pendiente" : "Marcar pagado"} title={ticket.pagado ? "Marcar pendiente" : "Marcar pagado"}>
            {ticket.pagado ? <CheckCircle2 /> : <Clock />}
          </Button>
        )}
        {puedeEditar && (
          <Button variant="ghost" size="icon" onClick={onEditar} className="text-muted-foreground" aria-label="Editar ticket">
            <Pencil />
          </Button>
        )}
      </div>
    </div>
  );
}
