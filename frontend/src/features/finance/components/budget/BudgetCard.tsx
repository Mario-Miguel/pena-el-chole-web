import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { ChevronDown, ChevronUp, Download, Plus, Trash2, TrendingDown, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Stat, StatGrid } from "@/shared/ui";
import { euros } from "@/shared/lib/format";
import { Budgets } from "../../api";
import { budgetCsv, isFromRolePanel, lineTotals } from "../../logic";
import type { BudgetIncome, BudgetItem, Budget } from "../../types";
import { BudgetLine } from "./BudgetLine";
import { notifyError } from "@/shared/lib/toasts";

interface BudgetCardProps {
  presupuesto: Budget;
  puedeEditar: boolean;
  onBorrar: (presupuesto: Budget) => void;
}

function descargar(nombre: string, contenido: string) {
  const url = URL.createObjectURL(new Blob([contenido], { type: "text/csv;charset=utf-8;" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}

/** Presupuesto de un año, plegable, con sus ingresos y partidas editables. */
export function BudgetCard({ presupuesto: ppto, puedeEditar, onBorrar }: BudgetCardProps) {
  const [abierta, setAbierta] = useState(false);
  const [partidas, setPartidas] = useState<BudgetItem[]>(() => (ppto.partidas || []).filter(p => !isFromRolePanel(p)));
  const [ingresos, setIngresos] = useState<BudgetIncome[]>(() => ppto.ingresos || []);
  const actualizar = Budgets.useUpdate();
  const t = lineTotals(partidas, ingresos);

  const cambiar = <L extends object>(fijar: (f: (prev: L[]) => L[]) => void) =>
    (i: number, campo: string, valor: string | number) => fijar(prev => prev.map((l, idx) => (idx === i ? { ...l, [campo]: valor } : l)));
  const quitar = <L,>(fijar: (f: (prev: L[]) => L[]) => void) =>
    (i: number) => fijar(prev => prev.filter((_, idx) => idx !== i));

  const guardar = async () => {
    try {
      // Se leen del servidor justo antes de guardar por si alguien las ha
      // cambiado desde el Panel de cargos
      const actual = await Budgets.client.get(ppto.id);
      const delPanel = (actual?.partidas || []).filter(isFromRolePanel);
      await actualizar.mutateAsync({ id: ppto.id, changes: { partidas: [...partidas, ...delPanel], ingresos } });
      toast.success("Presupuesto guardado");
    } catch (e) {
      notifyError(e, "No se ha podido guardar");
    }
  };

  const bloque = (titulo: ReactNode, resumen: ReactNode, contenido: ReactNode, vacio: string, hay: boolean, anadir: ReactNode) => (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-1">
        <p className="flex items-center gap-1.5 text-sm font-bold text-foreground">{titulo}</p>
        <span className="text-xs text-muted-foreground">{resumen}</span>
      </div>
      <div className="space-y-2">
        {contenido}
        {!hay && <p className="py-2 text-xs text-muted-foreground">{vacio}</p>}
      </div>
      {puedeEditar && anadir}
    </div>
  );

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="flex items-center justify-between gap-2 px-4 py-3">
        <button type="button" onClick={() => setAbierta(v => !v)} aria-expanded={abierta}
          className="flex min-h-10 min-w-0 flex-1 items-center justify-between gap-2 text-left">
          <div className="min-w-0">
            <p className="truncate text-lg font-bold text-brand">{ppto.titulo || `Presupuesto ${ppto.anio}`}</p>
            <p className="text-xs text-muted-foreground">{ppto.anio} · {partidas.length} partidas · {ingresos.length} ingresos</p>
          </div>
          {abierta ? <ChevronUp className="h-5 w-5 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-5 w-5 shrink-0 text-muted-foreground" />}
        </button>
        {puedeEditar && (
          <button type="button" onClick={() => onBorrar(ppto)} aria-label="Eliminar presupuesto"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive">
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {abierta && (
        <div className="space-y-6 border-t border-border px-4 py-4">
          <StatGrid className="grid-cols-2 lg:grid-cols-3">
            <Stat label="Gasto est." value={euros(t.gastoPrevisto)} tone="warning" />
            <Stat label="Gasto real" value={euros(t.gastoReal)} tone="danger" />
            <Stat label="Balance" value={euros(t.balanceReal)} tone={t.balanceReal >= 0 ? "success" : "danger"}
              className="col-span-2 lg:col-span-1" />
          </StatGrid>

          {bloque(
            <><TrendingUp className="h-4 w-4 text-success" /> Ingresos</>,
            <>Est: <b className="text-success">{euros(t.ingresoPrevisto)}</b> · Real: <b className="text-success">{euros(t.ingresoReal)}</b></>,
            ingresos.map((l, i) => (
              <BudgetLine key={i} linea={l} indice={i} conCategoria={false} deshabilitada={!puedeEditar}
                onCambiar={cambiar(setIngresos)} onQuitar={quitar(setIngresos)} />
            )),
            "Sin ingresos añadidos", ingresos.length > 0,
            <Button variant="outline" size="sm" className="mt-2"
              onClick={() => setIngresos(prev => [...prev, { concepto: "", importe_estimado: 0, importe_real: 0 }])}>
              <Plus /> Añadir ingreso
            </Button>,
          )}

          {bloque(
            <><TrendingDown className="h-4 w-4 text-destructive" /> Gastos</>,
            <>Est: <b className="text-warning">{euros(t.gastoPrevisto)}</b> · Real: <b className="text-destructive">{euros(t.gastoReal)}</b></>,
            partidas.map((l, i) => (
              <BudgetLine key={i} linea={l} indice={i} conCategoria deshabilitada={!puedeEditar}
                onCambiar={cambiar(setPartidas)} onQuitar={quitar(setPartidas)} />
            )),
            "Sin partidas añadidas", partidas.length > 0,
            <Button variant="outline" size="sm" className="mt-2"
              onClick={() => setPartidas(prev => [...prev, { concepto: "", categoria: "", importe_estimado: 0, importe_real: 0 }])}>
              <Plus /> Añadir partida
            </Button>,
          )}

          <div className="flex flex-wrap items-center gap-2 [&>*]:flex-1 sm:[&>*]:flex-none">
            <Button variant="outline" onClick={() => descargar(`presupuesto_${ppto.anio}.csv`, budgetCsv(partidas, ingresos))}>
              <Download /> Exportar CSV
            </Button>
            {puedeEditar && (
              <Button onClick={guardar} disabled={actualizar.isPending}>
                {actualizar.isPending ? "Guardando..." : "Guardar cambios"}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
