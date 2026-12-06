import { PackagePlus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EMPTY_LINE, lineTotals } from "../logic";
import type { EditableLine } from "../types";
import { TicketLineEditor } from "./TicketLineEditor";
import { TotalsSummary } from "./TotalsSummary";

interface TicketLinesProps {
  lineas: readonly EditableLine[];
  onCambiar: (actualizar: (lineas: EditableLine[]) => EditableLine[]) => void;
}

/** Productos del ticket (opcional). Si hay líneas, el importe sale de ellas. */
export function TicketLines({ lineas, onCambiar }: TicketLinesProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1 text-xs font-semibold text-muted-foreground">
          <PackagePlus className="h-3.5 w-3.5" />Productos (opcional)
        </span>
        <Button type="button" variant="ghost" size="sm" className="h-9 text-brand"
          onClick={() => onCambiar(ls => [...ls, { ...EMPTY_LINE }])}>
          <Plus />Añadir línea
        </Button>
      </div>
      {lineas.map((l, i) => (
        <TicketLineEditor key={i} linea={l} indice={i}
          onCambiar={(campo, valor) => onCambiar(ls => ls.map((x, j) => (j === i ? { ...x, [campo]: valor } : x)))}
          onQuitar={() => onCambiar(ls => ls.filter((_, j) => j !== i))} />
      ))}
      {lineas.length > 0 && <TotalsSummary totales={lineTotals(lineas)} />}
    </div>
  );
}
