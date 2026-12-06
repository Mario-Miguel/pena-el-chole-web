import { euros } from "@/shared/lib/format";
import { cn } from "@/lib/utils";
import type { LineTotals } from "../logic";

/** Base imponible, IVA y total de las líneas de un ticket. */
export function TotalsSummary({ totales, className }: { totales: LineTotals; className?: string }) {
  return (
    <div className={cn("space-y-1 rounded-xl border border-border bg-card p-3 text-sm", className)}>
      <div className="flex justify-between text-muted-foreground"><span>Base imponible</span><span className="tabular-nums">{euros(totales.base)}</span></div>
      <div className="flex justify-between text-warning"><span>Total IVA</span><span className="tabular-nums">{euros(totales.iva)}</span></div>
      <div className="flex justify-between border-t border-border pt-1 font-bold text-brand"><span>TOTAL</span><span className="tabular-nums">{euros(totales.total)}</span></div>
    </div>
  );
}
