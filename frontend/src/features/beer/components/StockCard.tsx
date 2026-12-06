import { AlertTriangle, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";
import { ProgressBar } from "@/shared/ui";
import type { TypeStock } from "../types";

interface StockCardProps {
  stock: TypeStock;
  puedeGestionar: boolean;
  onEditarMinimo: (stock: TypeStock) => void;
}

/** Stock restante de un tipo de cerveza, con su barra y el aviso de mínimo. */
export function StockCard({ stock: s, puedeGestionar, onEditarMinimo }: StockCardProps) {
  const porcentaje = s.total > 0 ? Math.max(0, (s.restante / s.total) * 100) : 0;

  return (
    <div className={cn("rounded-2xl border bg-card p-4 shadow-sm", s.bajo ? "border-warning/40" : "border-border")}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-lg">🍺</span>
          <span className="truncate text-sm font-bold text-foreground">{s.tipo}</span>
          {s.bajo && <AlertTriangle className="h-4 w-4 shrink-0 text-warning" />}
        </div>
        <div className="shrink-0 text-right">
          <span className={cn("text-xl font-black tabular-nums", s.bajo ? "text-warning" : "text-brand")}>{s.restante}</span>
          <span className="ml-1 text-xs text-muted-foreground">/ {s.total} uds.</span>
        </div>
      </div>
      <ProgressBar pct={porcentaje} tone={s.bajo ? "warning" : "brand"} className="mb-2" />
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          {s.consumido + s.consumido_ajuste} consumidas
          {s.consumido_ajuste > 0 && <span className="opacity-70"> (+{s.consumido_ajuste} ajuste)</span>}
        </span>
        {puedeGestionar ? (
          <button type="button" onClick={() => onEditarMinimo(s)}
            className="-my-2 flex min-h-9 items-center gap-1 rounded-lg px-2 transition-colors hover:bg-muted hover:text-brand">
            <Pencil className="h-3 w-3" /> Alerta en: <b className="ml-0.5">{s.stock_minimo || "—"}</b>
          </button>
        ) : (
          s.stock_minimo > 0 && <span>Alerta en: <b>{s.stock_minimo}</b></span>
        )}
      </div>
    </div>
  );
}
