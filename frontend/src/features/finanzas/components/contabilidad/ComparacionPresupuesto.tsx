import { useMemo, useState } from "react";
import { PiggyBank } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Seccion } from "@/shared/ui";
import { cn } from "@/lib/utils";
import { balanceDelAnio, fmt, totalesPresupuesto } from "../../logica";
import type { MovimientoContable, Presupuesto } from "../../tipos";

interface Props {
  presupuestos: Presupuesto[];
  movimientos: MovimientoContable[];
}

/**
 * Presupuesto del año (previsto y real anotado) frente a lo que dice la
 * contabilidad. Solo compara: el presupuesto no se suma al dinero total.
 */
export function ComparacionPresupuesto({ presupuestos, movimientos }: Props) {
  const anioActual = new Date().getFullYear();
  const anios = presupuestos.map(p => p.anio);
  const [anio, setAnio] = useState<number | undefined>(() => (anios.includes(anioActual) ? anioActual : anios[0]));
  const ppto = presupuestos.find(p => p.anio === anio);

  const balanceContabilidad = useMemo(() => (anio === undefined ? 0 : balanceDelAnio(movimientos, anio)), [movimientos, anio]);

  if (presupuestos.length === 0 || !ppto) return null;
  const t = totalesPresupuesto(ppto);

  const filas = [
    { etiqueta: "Previsto en el presupuesto", valor: t.balancePrevisto, detalle: `${fmt(t.ingresoPrevisto)} − ${fmt(t.gastoPrevisto)}` },
    { etiqueta: "Real anotado en el presupuesto", valor: t.balanceReal, detalle: `${fmt(t.ingresoReal)} − ${fmt(t.gastoReal)}` },
    { etiqueta: `Real según la contabilidad (${anio})`, valor: balanceContabilidad, detalle: "movimientos de ese año" },
  ];

  return (
    <Seccion
      titulo={<span className="flex items-center gap-1.5"><PiggyBank className="h-4 w-4 text-marca" /> Presupuesto</span>}
      acciones={anios.length > 1 && (
        <Select value={String(anio)} onValueChange={v => setAnio(parseInt(v, 10))}>
          <SelectTrigger className="h-8 w-24 text-xs" aria-label="Año"><SelectValue /></SelectTrigger>
          <SelectContent>{anios.map(a => <SelectItem key={a} value={String(a)}>{a}</SelectItem>)}</SelectContent>
        </Select>
      )}>
      <div className="space-y-2">
        {filas.map(f => (
          <div key={f.etiqueta} className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm text-foreground">{f.etiqueta}</p>
              <p className="text-[11px] text-muted-foreground">{f.detalle}</p>
            </div>
            <p className={cn("shrink-0 text-sm font-bold tabular-nums", f.valor >= 0 ? "text-exito" : "text-destructive")}>{fmt(f.valor)}</p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[11px] text-muted-foreground">
        Solo para comparar: el presupuesto no se suma al dinero total, porque sus importes reales son los mismos
        gastos e ingresos que ya están en la contabilidad.
      </p>
    </Seccion>
  );
}
