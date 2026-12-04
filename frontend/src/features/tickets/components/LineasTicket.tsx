import { PackagePlus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LINEA_VACIA, totalesLineas } from "../logica";
import type { LineaEditable } from "../tipos";
import { LineaTicketEditor } from "./LineaTicketEditor";
import { ResumenTotales } from "./ResumenTotales";

interface LineasTicketProps {
  lineas: readonly LineaEditable[];
  onCambiar: (actualizar: (lineas: LineaEditable[]) => LineaEditable[]) => void;
}

/** Productos del ticket (opcional). Si hay líneas, el importe sale de ellas. */
export function LineasTicket({ lineas, onCambiar }: LineasTicketProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1 text-xs font-semibold text-muted-foreground">
          <PackagePlus className="h-3.5 w-3.5" />Productos (opcional)
        </span>
        <Button type="button" variant="ghost" size="sm" className="h-9 text-marca"
          onClick={() => onCambiar(ls => [...ls, { ...LINEA_VACIA }])}>
          <Plus />Añadir línea
        </Button>
      </div>
      {lineas.map((l, i) => (
        <LineaTicketEditor key={i} linea={l} indice={i}
          onCambiar={(campo, valor) => onCambiar(ls => ls.map((x, j) => (j === i ? { ...x, [campo]: valor } : x)))}
          onQuitar={() => onCambiar(ls => ls.filter((_, j) => j !== i))} />
      ))}
      {lineas.length > 0 && <ResumenTotales totales={totalesLineas(lineas)} />}
    </div>
  );
}
