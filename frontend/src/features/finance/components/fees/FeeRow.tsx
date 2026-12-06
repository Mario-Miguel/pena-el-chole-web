import { Check, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { euros, formatDate } from "@/shared/lib/format";
import type { Fee } from "../../types";

interface FeeRowProps {
  cuota: Fee;
  puedeGestionar: boolean;
  ocupada?: boolean;
  onAlternar: (cuota: Fee) => void;
  onBorrar: (cuota: Fee) => void;
}

/** Una cuota: botón de pagada (solo gestores), concepto, importe y borrar. */
export function FeeRow({ cuota, puedeGestionar, ocupada, onAlternar, onBorrar }: FeeRowProps) {
  return (
    <div className={cn("flex items-center gap-3 px-4 py-3", cuota.pagada && "opacity-60")}>
      <button type="button" onClick={() => puedeGestionar && onAlternar(cuota)} disabled={!puedeGestionar || ocupada}
        aria-pressed={cuota.pagada} aria-label={cuota.pagada ? "Marcar como pendiente" : "Marcar como pagada"}
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
          cuota.pagada
            ? "border-success bg-success text-success-foreground"
            : "border-border text-transparent enabled:hover:border-success enabled:hover:text-success",
        )}>
        <Check className="h-4 w-4" />
      </button>
      <div className="min-w-0 flex-1">
        {puedeGestionar && <p className="truncate text-xs font-medium text-muted-foreground">{cuota.integrante_nombre}</p>}
        <p className={cn("truncate text-sm font-semibold", cuota.pagada ? "text-muted-foreground line-through" : "text-foreground")}>
          {cuota.concepto}
        </p>
        {cuota.pagada && cuota.fecha_pago && <p className="text-xs text-muted-foreground">{formatDate(cuota.fecha_pago)}</p>}
      </div>
      <span className={cn("shrink-0 text-sm font-black tabular-nums", cuota.pagada ? "text-success" : "text-destructive")}>
        {euros(cuota.importe)}
      </span>
      {puedeGestionar && (
        <button type="button" onClick={() => onBorrar(cuota)} aria-label="Eliminar cuota"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive">
          <Trash2 className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
