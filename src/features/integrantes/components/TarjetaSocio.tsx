import { Check, ChevronDown, X } from "lucide-react";
import { Insignia } from "@/shared/ui";
import { euros, fecha } from "@/shared/lib/formato";
import { cn } from "@/lib/utils";
import type { Cuota } from "@/features/finanzas/tipos";
import type { Integrante } from "../tipos";
import { inicial } from "@/shared/lib/nombres";
import { infoCategoria } from "../logica";

interface TarjetaSocioProps {
  integrante: Integrante;
  cuotas: readonly Cuota[];
  abierta: boolean;
  onAlternar: () => void;
  onCambiarPago: (cuota: Cuota) => void;
}

/** Miembro con el estado de sus cuotas; al abrirla se marcan pagadas/pendientes. */
export function TarjetaSocio({ integrante, cuotas, abierta, onAlternar, onCambiarPago }: TarjetaSocioProps) {
  const tienePendiente = cuotas.some(c => !c.pagada);
  return (
    <div className={cn("overflow-hidden rounded-2xl border bg-card shadow-sm", tienePendiente ? "border-destructive/30" : "border-border")}>
      <button type="button" onClick={onAlternar} aria-expanded={abierta}
        className="flex min-h-12 w-full items-center gap-3 px-4 py-3 text-left">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-black text-marca">
          {inicial(integrante.nombre)}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold leading-tight text-foreground">{integrante.nombre}</p>
          <p className="truncate text-xs capitalize text-muted-foreground">
            {infoCategoria(integrante.categoria)?.etiqueta ?? integrante.categoria}{integrante.cargo ? ` · ${integrante.cargo}` : ""}
          </p>
        </div>
        {cuotas.length > 0 && (cuotas.every(c => c.pagada)
          ? <Insignia tono="exito"><Check className="h-3 w-3" />Pagada</Insignia>
          : <Insignia tono="peligro"><X className="h-3 w-3" />Pendiente</Insignia>)}
        <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", abierta && "rotate-180")} />
      </button>

      {abierta && (
        <div className="space-y-2 border-t border-border bg-muted px-3 py-3 sm:px-4">
          {cuotas.length === 0
            ? <p className="py-2 text-center text-xs text-muted-foreground">Sin cuotas registradas</p>
            : cuotas.map(c => (
              <div key={c.id} className="flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{c.concepto}</p>
                  <p className="text-xs text-muted-foreground">
                    {euros(c.importe)}{c.pagada && c.fecha_pago ? ` · Pagado el ${fecha(c.fecha_pago)}` : ""}
                  </p>
                </div>
                <button type="button" onClick={() => onCambiarPago(c)}
                  aria-label={c.pagada ? `Marcar ${c.concepto} como pendiente` : `Marcar ${c.concepto} como pagada`}
                  className={cn(
                    "min-h-8 shrink-0 rounded-full px-3 text-xs font-bold transition-colors",
                    c.pagada ? "bg-exito/10 text-exito" : "bg-destructive/10 text-destructive",
                  )}>
                  {c.pagada ? "Pagada ✓" : "Pendiente"}
                </button>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
