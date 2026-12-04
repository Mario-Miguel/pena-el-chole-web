import { Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { CATEGORIAS_PRESUPUESTO } from "../../logica";
import type { PartidaPresupuesto } from "../../tipos";

type Campo = "concepto" | "categoria" | "importe_estimado" | "importe_real";
const SIN_CATEGORIA = "__ninguna__";

interface LineaPresupuestoProps {
  linea: PartidaPresupuesto;
  indice: number;
  /** Las partidas de gasto llevan categoría; los ingresos no. */
  conCategoria: boolean;
  deshabilitada: boolean;
  onCambiar: (indice: number, campo: Campo, valor: string | number) => void;
  onQuitar: (indice: number) => void;
}

/**
 * Una línea editable (concepto, categoría, estimado, real). En móvil el
 * concepto ocupa una fila y los importes van debajo.
 */
export function LineaPresupuesto({ linea, indice, conCategoria, deshabilitada, onCambiar, onQuitar }: LineaPresupuestoProps) {
  const importe = (campo: "importe_estimado" | "importe_real", texto: string) => (
    <Input type="number" inputMode="decimal" value={linea[campo] ?? ""} placeholder={texto} disabled={deshabilitada}
      aria-label={texto} className="h-9"
      onChange={e => onCambiar(indice, campo, parseFloat(e.target.value) || 0)} />
  );

  return (
    <div className="flex items-start gap-2">
      <span className="w-5 shrink-0 pt-2 text-right text-xs text-muted-foreground">{indice + 1}.</span>
      <div className={cn("grid min-w-0 flex-1 grid-cols-2 gap-2",
        conCategoria ? "sm:grid-cols-[minmax(0,1fr)_8rem_6rem_6rem]" : "sm:grid-cols-[minmax(0,1fr)_6rem_6rem]")}>
        <Input value={linea.concepto ?? ""} placeholder="Concepto" disabled={deshabilitada} aria-label="Concepto"
          className="col-span-2 h-9 sm:col-span-1"
          onChange={e => onCambiar(indice, "concepto", e.target.value)} />
        {conCategoria && (
          <Select value={linea.categoria || SIN_CATEGORIA} disabled={deshabilitada}
            onValueChange={v => onCambiar(indice, "categoria", v === SIN_CATEGORIA ? "" : v)}>
            <SelectTrigger className="col-span-2 h-9 sm:col-span-1" aria-label="Categoría"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={SIN_CATEGORIA}>Cat.</SelectItem>
              {CATEGORIAS_PRESUPUESTO.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
        {importe("importe_estimado", "Est. €")}
        {importe("importe_real", "Real €")}
      </div>
      {!deshabilitada && (
        <button type="button" onClick={() => onQuitar(indice)} aria-label="Quitar línea"
          className="flex h-9 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive">
          <Trash2 className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
