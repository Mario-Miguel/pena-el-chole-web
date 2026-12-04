import { Package, Pencil, Trash2 } from "lucide-react";
import { aNumero, euros, fechaCorta } from "@/shared/lib/formato";
import type { LoteCerveza } from "../tipos";

interface FilaLoteProps {
  lote: LoteCerveza;
  puedeGestionar: boolean;
  onEditar: (lote: LoteCerveza) => void;
  onBorrar: (lote: LoteCerveza) => void;
}

/** Un lote del historial de compras. */
export function FilaLote({ lote, puedeGestionar, onEditar, onBorrar }: FilaLoteProps) {
  const coste = aNumero(lote.coste);
  const ajuste = aNumero(lote.consumido_ajuste);
  const precioUnidad = lote.cantidad > 0 && coste > 0 ? coste / lote.cantidad : null;

  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-3 shadow-sm">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-marca">
        <Package className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-foreground">{lote.tipo}</p>
        <p className="text-xs text-muted-foreground">
          {fechaCorta(lote.fecha) || "—"} · <b>{lote.cantidad} uds.</b>
          {ajuste > 0 && <span className="text-aviso"> · {ajuste} consumidas (ajuste)</span>}
          {coste > 0 && <> · {euros(coste)}{precioUnidad && <span className="opacity-70"> ({euros(precioUnidad)}/ud)</span>}</>}
        </p>
        {lote.notas && <p className="truncate text-xs italic text-muted-foreground">{lote.notas}</p>}
      </div>
      {puedeGestionar && (
        <div className="flex shrink-0 items-center gap-1">
          <button type="button" onClick={() => onEditar(lote)} aria-label="Editar lote"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-marca">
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
