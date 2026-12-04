import { useState, type ReactNode } from "react";
import { CheckCircle2, Clock, Pencil, User, ZoomIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DialogoAdaptable } from "@/shared/ui";
import { euros, fechaCorta } from "@/shared/lib/formato";
import { describirLinea, calcularLinea, importeTicket, totalesLineas } from "../logica";
import type { TicketFactura } from "../tipos";
import { InsigniasTicket } from "./InsigniasTicket";
import { ResumenTotales } from "./ResumenTotales";
import { VisorFotos } from "./VisorFotos";

interface TicketDetalleProps {
  ticket: TicketFactura;
  puedeGestionar: boolean;
  puedeEditar: boolean;
  cambiandoPago: boolean;
  onCerrar: () => void;
  onEditar: () => void;
  onCambiarPago: (ticket: TicketFactura) => void;
}

function Dato({ etiqueta, children, destacado }: { etiqueta: string; children: ReactNode; destacado?: boolean }) {
  return (
    <div className={destacado ? "rounded-xl bg-primary/5 p-3" : "rounded-xl bg-muted p-3"}>
      <p className="mb-0.5 text-[11px] text-muted-foreground">{etiqueta}</p>
      <div className={destacado ? "text-sm font-bold text-marca" : "text-sm font-semibold text-foreground"}>{children}</div>
    </div>
  );
}

/** Ficha de solo lectura de un ticket, con las fotos a pantalla completa. */
export function TicketDetalle({ ticket, puedeGestionar, puedeEditar, cambiandoPago, onCerrar, onEditar, onCambiarPago }: TicketDetalleProps) {
  const [visor, setVisor] = useState<number | null>(null);
  const fotos = ticket.fotos ?? [];
  const items = ticket.items ?? [];
  const total = importeTicket(ticket);

  const pie = (puedeGestionar || puedeEditar) && (
    <div className="flex w-full gap-2">
      {puedeGestionar && (
        <Button variant="outline" className="h-11 flex-1" disabled={cambiandoPago} onClick={() => onCambiarPago(ticket)}>
          {ticket.pagado ? <><Clock />Marcar pendiente</> : <><CheckCircle2 className="text-exito" />Marcar pagado</>}
        </Button>
      )}
      {puedeEditar && <Button className="h-11 flex-1" onClick={onEditar}><Pencil />Editar</Button>}
    </div>
  );

  return (
    <DialogoAdaptable abierto onCambiar={v => { if (!v) onCerrar(); }} titulo={ticket.nombre || "Ticket"} pie={pie || undefined}>
      <div className="space-y-4 pb-2">
        <div className="flex flex-wrap gap-2"><InsigniasTicket ticket={ticket} conCarpeta conFechaPago /></div>

        {fotos.length > 0 && (
          <div>
            <p className="mb-2 text-xs font-semibold text-muted-foreground">Fotos ({fotos.length})</p>
            <div className="grid grid-cols-3 gap-2">
              {fotos.map((url, i) => (
                <button key={`${url}-${i}`} type="button" onClick={() => setVisor(i)} aria-label={`Ver foto ${i + 1}`}
                  className="relative aspect-square overflow-hidden rounded-lg border border-border">
                  <img src={url} alt="" className="h-full w-full object-cover" />
                  <ZoomIn className="absolute bottom-1 right-1 h-4 w-4 text-primary-foreground drop-shadow" />
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          {ticket.fecha && <Dato etiqueta="Fecha">{fechaCorta(ticket.fecha)}</Dato>}
          {total > 0 && <Dato etiqueta="Importe total" destacado>{euros(total)}</Dato>}
          {ticket.proveedor && <Dato etiqueta="Proveedor">{ticket.proveedor}</Dato>}
          {ticket.integrante_nombre && (
            <Dato etiqueta="Comprador"><span className="flex items-center gap-1"><User className="h-3 w-3" />{ticket.integrante_nombre}</span></Dato>
          )}
        </div>

        {items.length > 0 && (
          <div>
            <p className="mb-2 text-xs font-semibold text-muted-foreground">Productos</p>
            <div className="divide-y divide-border rounded-xl border border-border">
              {items.map((it, i) => (
                <div key={i} className="flex items-start justify-between gap-2 p-3">
                  <div className="min-w-0">
                    <p className="text-sm text-foreground">{it.nombre || "Producto"}</p>
                    <p className="text-[11px] text-muted-foreground">{describirLinea(it, euros)}</p>
                  </div>
                  <p className="shrink-0 text-sm font-bold tabular-nums text-marca">{euros(calcularLinea(it).totalLinea)}</p>
                </div>
              ))}
            </div>
            <ResumenTotales totales={totalesLineas(items)} className="mt-2 bg-muted" />
          </div>
        )}

        {ticket.notas && <Dato etiqueta="Notas"><p className="whitespace-pre-wrap font-normal">{ticket.notas}</p></Dato>}
      </div>
      <VisorFotos fotos={fotos} indice={visor} onCambiar={setVisor} />
    </DialogoAdaptable>
  );
}
