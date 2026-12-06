import { Package, Pencil, Trash2 } from "lucide-react";
import { toNumber, euros, shortDate } from "@/shared/lib/format";
import type { BeerBatch } from "../types";

interface BatchRowProps {
  lote: BeerBatch;
  puedeGestionar: boolean;
  onEditar: (lote: BeerBatch) => void;
  onBorrar: (lote: BeerBatch) => void;
}

/** Un lote del historial de compras. */
export function BatchRow({ lote, puedeGestionar, onEditar, onBorrar }: BatchRowProps) {
  const coste = toNumber(lote.coste);
  const ajuste = toNumber(lote.consumido_ajuste);
  const precioUnidad = lote.cantidad > 0 && coste > 0 ? coste / lote.cantidad : null;

  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-3 shadow-sm">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-brand">
        <Package className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-foreground">{lote.tipo}</p>
        <p className="text-xs text-muted-foreground">
          {shortDate(lote.fecha) || "—"} · <b>{lote.cantidad} uds.</b>
          {ajuste > 0 && <span className="text-warning"> · {ajuste} consumidas (ajuste)</span>}
          {coste > 0 && <> · {euros(coste)}{precioUnidad && <span className="opacity-70"> ({euros(precioUnidad)}/ud)</span>}</>}
        </p>
        {lote.notas && <p className="truncate text-xs italic text-muted-foreground">{lote.notas}</p>}
      </div>
      {puedeGestionar && (
        <div className="flex shrink-0 items-center gap-1">
          <button type="button" onClick={() => onEditar(lote)} aria-label="Editar lote"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-brand">
            <Pencil className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => onBorrar(lote)} aria-label="Eliminar lote"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
