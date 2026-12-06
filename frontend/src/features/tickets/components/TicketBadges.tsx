import { CheckCircle2, Clock, Folder } from "lucide-react";
import { StatusBadge } from "@/shared/ui";
import { formatDate } from "@/shared/lib/format";
import { typeInfo } from "../logic";
import type { Ticket } from "../types";

/** Tipo, estado de pago y (opcional) carpeta de un ticket. */
export function TicketBadges({ ticket, conCarpeta, conFechaPago }: { ticket: Ticket; conCarpeta?: boolean; conFechaPago?: boolean }) {
  const tipo = typeInfo(ticket.tipo);
  return (
    <>
      <StatusBadge tone={tipo.tono}>{tipo.etiqueta}</StatusBadge>
      {conCarpeta && ticket.carpeta && <StatusBadge tone="warning"><Folder className="h-3 w-3" />{ticket.carpeta}</StatusBadge>}
      {ticket.pagado
        ? <StatusBadge tone="success"><CheckCircle2 className="h-3 w-3" />Pagado{conFechaPago && ticket.fecha_pago ? ` · ${formatDate(ticket.fecha_pago, "d MMM yy")}` : ""}</StatusBadge>
        : <StatusBadge tone="danger"><Clock className="h-3 w-3" />{conFechaPago ? "Pendiente de pago" : "Pendiente"}</StatusBadge>}
    </>
  );
}
