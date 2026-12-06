import { useMemo, useState } from "react";
import { FilterX, Plus, Scale, Trash2, TrendingDown, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loading, ConfirmDialog, LoadError, Stat, EmptyState, StatusBadge, StatGrid, type Tone } from "@/shared/ui";
import { cn } from "@/lib/utils";
import { euros, signedEuros } from "@/shared/lib/format";
import { usePermissions } from "@/shared/lib/permissions";
import { CashMovements } from "../../api";
import { CASH_CATEGORIES, filterCashMovements, cashSummary, toNum } from "../../logic";
import { NewCashMovementDialog } from "./NewCashMovementDialog";
import { notifyError } from "@/shared/lib/toasts";

const TONO_CATEGORIA: Record<string, Tone> = {
  cuota: "info", compra: "danger", donacion: "success", subvencion: "success",
  evento: "brand", deuda: "warning", otros: "neutral",
};
const TODAS = "todas";

/** Pestaña Libro de caja: movimientos manuales con signo, filtros por mes y categoría. */
export default function CashbookContent() {
  const { tieneCargo } = usePermissions();
  const puedeEditar = tieneCargo(["presidente", "vicepresidente", "tesorero"]);
  const { data: movimientos = [], isLoading, isError, error, refetch } = CashMovements.useList({ sort: "-fecha" });
  const borrar = CashMovements.useDelete();

  const [mes, setMes] = useState("");
  const [categoria, setCategoria] = useState(TODAS);
  const [nuevo, setNuevo] = useState(false);
  const [aBorrar, setABorrar] = useState<string | null>(null);

  const filtrados = useMemo(
    () => filterCashMovements(movimientos, mes, categoria === TODAS ? "" : categoria),
    [movimientos, mes, categoria],
  );
  const { saldo, ingresos, gastos } = cashSummary(filtrados);

  const confirmarBorrar = async () => {
    const id = aBorrar;
    setABorrar(null);
    if (!id) return;
    try {
      await borrar.mutateAsync(id);
    } catch (e) {
      notifyError(e, "No se ha podido eliminar");
    }
  };

  if (isLoading) return <Loading />;
  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;

  return (
    <div className="space-y-4">
      <StatGrid className="grid-cols-2 lg:grid-cols-3">
        <Stat label="Ingresos" value={`+${euros(ingresos)}`} tone="success" icon={TrendingUp} />
        <Stat label="Gastos" value={`-${euros(gastos)}`} tone="danger" icon={TrendingDown} />
        <Stat label="Saldo" value={euros(saldo)} tone={saldo >= 0 ? "info" : "warning"} icon={Scale}
          className="col-span-2 lg:col-span-1" />
      </StatGrid>

      <div className="flex flex-wrap gap-2">
        <Input type="month" value={mes} onChange={e => setMes(e.target.value)} aria-label="Mes" className="min-w-0 flex-1 basis-36" />
        <Select value={categoria} onValueChange={setCategoria}>
          <SelectTrigger className="min-w-0 flex-1 basis-36" aria-label="Categoría"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={TODAS}>Todas</SelectItem>
            {Object.entries(CASH_CATEGORIES).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
        {(mes || categoria !== TODAS) && (
          <Button variant="outline" size="icon" onClick={() => { setMes(""); setCategoria(TODAS); }} aria-label="Quitar filtros">
            <FilterX />
          </Button>
        )}
        {puedeEditar && (
          <Button onClick={() => setNuevo(true)} className="w-full sm:w-auto">
            <Plus /> Añadir
          </Button>
        )}
      </div>

      {filtrados.length === 0 ? (
        <EmptyState title="Sin movimientos registrados" />
      ) : (
        <div className="space-y-2">
          {filtrados.map(m => {
            const cantidad = toNum(m.cantidad);
            const ingreso = cantidad >= 0;
            const Icono = ingreso ? TrendingUp : TrendingDown;
            return (
              <div key={m.id} className="flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-3 shadow-sm sm:px-4">
                <div className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                  ingreso ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive")}>
                  <Icono className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{m.concepto}</p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-muted-foreground">{m.fecha}</span>
                    <StatusBadge tone={TONO_CATEGORIA[m.categoria ?? ""] ?? "neutro"}>
                      {CASH_CATEGORIES[m.categoria as keyof typeof CASH_CATEGORIES] ?? m.categoria}
                    </StatusBadge>
                  </div>
                </div>
                <span className={cn("shrink-0 text-sm font-bold tabular-nums sm:text-base", ingreso ? "text-success" : "text-destructive")}>
                  {signedEuros(cantidad)}
                </span>
                {puedeEditar && (
                  <button type="button" onClick={() => setABorrar(m.id)} aria-label="Eliminar movimiento"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {puedeEditar && <NewCashMovementDialog abierto={nuevo} onCambiar={setNuevo} />}
      <ConfirmDialog open={!!aBorrar} message="¿Eliminar este movimiento?" confirmText="Eliminar"
        onConfirm={confirmarBorrar} onCancel={() => setABorrar(null)} />
    </div>
  );
}
