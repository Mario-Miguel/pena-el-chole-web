import { CheckCircle2, Clock, Folder } from "lucide-react";
import { Insignia } from "@/shared/ui";
import { fecha } from "@/shared/lib/formato";
import { infoTipo } from "../logica";
import type { TicketFactura } from "../tipos";

/** Tipo, estado de pago y (opcional) carpeta de un ticket. */
export function InsigniasTicket({ ticket, conCarpeta, conFechaPago }: { ticket: TicketFactura; conCarpeta?: boolean; conFechaPago?: boolean }) {
  const tipo = infoTipo(ticket.tipo);
  return (
    <>
      <Insignia tono={tipo.tono}>{tipo.etiqueta}</Insignia>
      {conCarpeta && ticket.carpeta && <Insignia tono="aviso"><Folder className="h-3 w-3" />{ticket.carpeta}</Insignia>}
      {ticket.pagado
        ? <Insignia tono="exito"><CheckCircle2 className="h-3 w-3" />Pagado{conFechaPago && ticket.fecha_pago ? ` · ${fecha(ticket.fecha_pago, "d MMM yy")}` : ""}</Insignia>
        : <Insignia tono="peligro"><Clock className="h-3 w-3" />{conFechaPago ? "Pendiente de pago" : "Pendiente"}</Insignia>}
    </>
  );
}
