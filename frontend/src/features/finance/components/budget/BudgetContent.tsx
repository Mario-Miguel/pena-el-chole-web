import { useState } from "react";
import { PiggyBank, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loading, ConfirmDialog, LoadError, EmptyState } from "@/shared/ui";
import { FINANCE_ROLES, usePermissions } from "@/shared/lib/permissions";
import { Budgets } from "../../api";
import type { Budget } from "../../types";
import { BudgetCard } from "./BudgetCard";
import { notifyError } from "@/shared/lib/toasts";

/** Pestaña Presupuesto: uno por año. Los crean y editan presidencia, tesorero y admin. */
export default function BudgetContent() {
  const { tieneCargo } = usePermissions();
  const puedeEditar = tieneCargo(FINANCE_ROLES);
  const { data: presupuestos = [], isLoading, isError, error, refetch } = Budgets.useList({ sort: "-anio" });
  const crear = Budgets.useCreate();
  const borrar = Budgets.useDelete();
  const [nuevoAnio, setNuevoAnio] = useState("");
  const [aBorrar, setABorrar] = useState<Budget | null>(null);

  const crearPresupuesto = async () => {
    const anio = parseInt(nuevoAnio, 10);
    if (!anio) return;
    try {
      await crear.mutateAsync({ anio, partidas: [], ingresos: [] });
      setNuevoAnio("");
    } catch (e) {
      notifyError(e, "No se ha podido crear el presupuesto");
    }
  };

  const confirmarBorrar = async () => {
    const ppto = aBorrar;
    setABorrar(null);
    if (!ppto) return;
    try {
      await borrar.mutateAsync(ppto.id);
    } catch (e) {
      notifyError(e, "No se ha podido eliminar");
    }
  };

  if (isLoading) return <Loading />;
  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;

  return (
    <div className="space-y-4">
      {puedeEditar && (
        <div className="flex gap-2">
          <Input type="number" inputMode="numeric" value={nuevoAnio} onChange={e => setNuevoAnio(e.target.value)}
            placeholder={`Nuevo año (ej: ${new Date().getFullYear()})`} aria-label="Año del nuevo presupuesto"
            onKeyDown={e => { if (e.key === "Enter") void crearPresupuesto(); }} />
          <Button onClick={crearPresupuesto} disabled={!nuevoAnio || crear.isPending}>
            <Plus /> Crear
          </Button>
        </div>
      )}

      {presupuestos.length === 0 ? (
        <EmptyState icon={PiggyBank} title={puedeEditar ? "Crea el primer presupuesto" : "No hay presupuestos disponibles"} />
      ) : (
        <div className="space-y-4">
          {presupuestos.map(p => <BudgetCard key={p.id} presupuesto={p} puedeEditar={puedeEditar} onBorrar={setABorrar} />)}
        </div>
      )}

      <ConfirmDialog open={!!aBorrar} message="¿Eliminar este presupuesto?" confirmText="Eliminar"
        onConfirm={confirmarBorrar} onCancel={() => setABorrar(null)} />
    </div>
  );
}
