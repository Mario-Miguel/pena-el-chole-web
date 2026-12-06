import { useMemo, useState } from "react";
import { AlertCircle, Check, CheckCircle2, Euro, Plus, Trash2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Stat, StatusBadge, StatGrid, Section } from "@/shared/ui";
import { euros, formatDate, todayISO } from "@/shared/lib/format";
import { cn } from "@/lib/utils";
import { withBackend } from "@/components/shared/UnderConstruction";
import { SupplierDebts } from "../api";
import { debtsSummary } from "../logic";
import type { SupplierDebt, Supplier } from "../types";
import { DebtForm } from "./DebtForm";
import { notifyFailure } from "@/shared/lib/toasts";

interface DebtsSectionProps {
  proveedores: readonly Supplier[];
}

/** Deudas de la peña con proveedores del catálogo. */
function DeudasSeccion({ proveedores }: DebtsSectionProps) {
  const { data: deudas = [] } = SupplierDebts.useList({ sort: "-created_date" });
  const actualizar = SupplierDebts.useUpdate();
  const borrar = SupplierDebts.useDelete();
  const [creando, setCreando] = useState(false);
  const [aBorrar, setABorrar] = useState<SupplierDebt | null>(null);
  const resumen = useMemo(() => debtsSummary(deudas), [deudas]);
  const nombreProveedor = (id: string) => proveedores.find(p => p.id === id)?.nombre ?? "Proveedor eliminado";

  const cambiarPago = (d: SupplierDebt) =>
    actualizar.mutate({ id: d.id, changes: { pagado: !d.pagado, fecha_pago: d.pagado ? null : todayISO() } }, {
      onError: e => notifyFailure(e, "No se pudo actualizar la deuda"),
    });

  const confirmarBorrado = () => {
    if (!aBorrar) return;
    borrar.mutate(aBorrar.id, { onError: e => notifyFailure(e, "No se pudo borrar la deuda") });
    setABorrar(null);
  };

  return (
    <Section title={<span className="flex items-center gap-1.5"><Euro className="h-4 w-4 text-brand" />Deudas con proveedores</span>}
      actions={<Button size="sm" variant="outline" className="h-9" onClick={() => setCreando(true)}><Plus />Nueva deuda</Button>}>
      <div className="space-y-3">
        <StatGrid className="lg:grid-cols-2">
          <Stat label="Pendiente" value={euros(resumen.totalPendiente)} detail={`${resumen.pendientes} deuda(s)`} tone="danger" />
          <Stat label="Pagado" value={euros(resumen.totalPagado)} detail={`${resumen.pagadas} deuda(s)`} tone="success" />
        </StatGrid>

        {deudas.length === 0
          ? <p className="py-6 text-center text-sm text-muted-foreground">Sin deudas registradas</p>
          : (
            <ul className="space-y-2">
              {deudas.map(d => (
                <li key={d.id} className={cn("flex items-center gap-2 rounded-xl border px-3 py-2",
                  d.pagado ? "border-success/20 bg-success/5" : "border-destructive/20 bg-destructive/5")}>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">{nombreProveedor(d.proveedor_id)}</p>
                    {d.concepto && <p className="truncate text-xs text-muted-foreground">{d.concepto}</p>}
                    <div className="mt-0.5 flex flex-wrap items-center gap-2">
                      {d.fecha_vencimiento && <span className="text-[11px] text-muted-foreground">Vence: {formatDate(d.fecha_vencimiento, "d MMM yy")}</span>}
                      {d.pagado
                        ? <StatusBadge tone="success"><CheckCircle2 className="h-3 w-3" />Pagada{d.fecha_pago ? ` · ${formatDate(d.fecha_pago, "d MMM yy")}` : ""}</StatusBadge>
                        : <StatusBadge tone="danger"><AlertCircle className="h-3 w-3" />Pendiente</StatusBadge>}
                    </div>
                  </div>
                  <span className={cn("shrink-0 text-sm font-bold tabular-nums", d.pagado ? "text-success" : "text-destructive")}>{euros(d.importe)}</span>
                  <div className="flex shrink-0 gap-1">
                    <Button variant="ghost" size="icon" onClick={() => cambiarPago(d)}
                      className={d.pagado ? "text-muted-foreground hover:text-warning" : "text-muted-foreground hover:text-success"}
                      aria-label={d.pagado ? "Marcar pendiente" : "Marcar pagada"} title={d.pagado ? "Marcar pendiente" : "Marcar pagada"}>
                      {d.pagado ? <Undo2 /> : <Check />}
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setABorrar(d)}
                      className="text-muted-foreground hover:text-destructive" aria-label="Borrar deuda">
                      <Trash2 />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
      </div>
      {creando && <DebtForm proveedores={proveedores} onCerrar={() => setCreando(false)} />}
      <ConfirmDialog open={!!aBorrar} message={`¿Borrar la deuda con ${aBorrar ? nombreProveedor(aBorrar.proveedor_id) : ""}?`}
        onConfirm={confirmarBorrado} onCancel={() => setABorrar(null)} />
    </Section>
  );
}

export default withBackend(DeudasSeccion, ["DeudaProveedor", "Proveedor"], { compacto: true, titulo: "Deudas con proveedores" });
