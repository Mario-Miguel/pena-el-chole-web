import type { ReactNode } from "react";
import { Tag, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { euros } from "@/shared/lib/formato";
import { calcularLinea } from "../logica";
import type { LineaEditable } from "../tipos";

interface LineaTicketEditorProps {
  linea: LineaEditable;
  indice: number;
  onCambiar: <K extends keyof LineaEditable>(campo: K, valor: LineaEditable[K]) => void;
  onQuitar: () => void;
}

function Mini({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <label className="block space-y-0.5">
      <span className="block text-[11px] text-muted-foreground">{etiqueta}</span>
      {children}
    </label>
  );
}

/** Una línea de producto: nombre, precio con/sin IVA, cantidad, IVA y descuento. */
export function LineaTicketEditor({ linea, indice, onCambiar, onQuitar }: LineaTicketEditorProps) {
  const c = calcularLinea(linea);
  const id = `linea-${indice}`;
  return (
    <div className="space-y-2 rounded-xl bg-muted p-3">
      <div className="flex items-center gap-2">
        <Input className="h-10 bg-background" placeholder="Nombre del producto" aria-label="Nombre del producto"
          value={linea.nombre} onChange={e => onCambiar("nombre", e.target.value)} />
        <Button type="button" variant="ghost" size="icon" className="h-10 w-10 shrink-0 text-muted-foreground hover:text-destructive"
          onClick={onQuitar} aria-label="Quitar línea">
          <X />
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <Checkbox id={`${id}-iva`} checked={linea.precio_incluye_iva}
          onCheckedChange={v => onCambiar("precio_incluye_iva", v === true)} />
        <label htmlFor={`${id}-iva`} className="py-1 text-xs text-muted-foreground">Precio ya incluye IVA</label>
      </div>

      <div className="grid grid-cols-4 gap-2">
        <div className="col-span-2">
          <Mini etiqueta={linea.precio_incluye_iva ? "Precio c/IVA (€)" : "Precio s/IVA (€)"}>
            <Input type="number" inputMode="decimal" min="0" step="0.01" placeholder="0.00" className="h-10 bg-background text-right"
              value={linea.precio} onChange={e => onCambiar("precio", e.target.value)} />
          </Mini>
        </div>
        <Mini etiqueta="Cant.">
          <Input type="number" inputMode="numeric" min="1" step="1" placeholder="1" className="h-10 bg-background px-2 text-right"
            value={linea.cantidad} onChange={e => onCambiar("cantidad", e.target.value)} />
        </Mini>
        <Mini etiqueta="IVA %">
          <Input type="number" inputMode="decimal" min="0" max="100" step="1" placeholder="21" className="h-10 bg-background px-2 text-right"
            value={linea.iva} onChange={e => onCambiar("iva", e.target.value)} />
        </Mini>
      </div>

      <label className="flex items-center gap-2 text-xs text-muted-foreground">
        <Tag className="h-3.5 w-3.5 shrink-0" />Descuento
        <Input type="number" inputMode="decimal" min="0" max="100" step="0.1" placeholder="0" className="h-9 w-20 bg-background text-right"
          value={linea.descuento} onChange={e => onCambiar("descuento", e.target.value)} />
        %
      </label>

      {parseFloat(linea.precio) > 0 && (
        <div className="grid grid-cols-3 gap-2 border-t border-border pt-2 text-center">
          <div><p className="text-[11px] text-muted-foreground">Base/u</p><p className="text-xs font-semibold tabular-nums">{euros(c.baseUnidad)}</p></div>
          <div><p className="text-[11px] text-muted-foreground">IVA/u</p><p className="text-xs font-semibold tabular-nums text-aviso">{euros(c.ivaUnidad)}</p></div>
          <div><p className="text-[11px] text-muted-foreground">Total línea</p><p className="text-xs font-bold tabular-nums text-marca">{euros(c.totalLinea)}</p></div>
        </div>
      )}
    </div>
  );
}
