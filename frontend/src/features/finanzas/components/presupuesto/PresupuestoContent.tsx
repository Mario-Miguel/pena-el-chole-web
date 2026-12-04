import { useState } from "react";
import { PiggyBank, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Cargando, DialogoConfirmar, ErrorCarga, EstadoVacio } from "@/shared/ui";
import { CARGOS_FINANZAS, usePermisos } from "@/shared/lib/permisos";
import { Presupuestos } from "../../api";
import type { Presupuesto } from "../../tipos";
import { TarjetaPresupuesto } from "./TarjetaPresupuesto";
import { avisarError } from "@/shared/lib/avisos";

/** Pestaña Presupuesto: uno por año. Los crean y editan presidencia, tesorero y admin. */
export default function PresupuestoContent() {
  const { tieneCargo } = usePermisos();
  const puedeEditar = tieneCargo(CARGOS_FINANZAS);
  const { data: presupuestos = [], isLoading, isError, error, refetch } = Presupuestos.useLista({ sort: "-anio" });
  const crear = Presupuestos.useCrear();
  const borrar = Presupuestos.useBorrar();
  const [nuevoAnio, setNuevoAnio] = useState("");
  const [aBorrar, setABorrar] = useState<Presupuesto | null>(null);

  const crearPresupuesto = async () => {
    const anio = parseInt(nuevoAnio, 10);
    if (!anio) return;
    try {
      await crear.mutateAsync({ anio, partidas: [], ingresos: [] });
      setNuevoAnio("");
    } catch (e) {
      avisarError(e, "No se ha podido crear el presupuesto");
    }
  };

  const confirmarBorrar = async () => {
    const ppto = aBorrar;
    setABorrar(null);
    if (!ppto) return;
    try {
      await borrar.mutateAsync(ppto.id);
    } catch (e) {
      avisarError(e, "No se ha podido eliminar");
    }
  };

  if (isLoading) return <Cargando />;
  if (isError) return <ErrorCarga error={error} onReintentar={() => void refetch()} />;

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
        <EstadoVacio icono={PiggyBank} titulo={puedeEditar ? "Crea el primer presupuesto" : "No hay presupuestos disponibles"} />
      ) : (
        <div className="space-y-4">
          {presupuestos.map(p => <TarjetaPresupuesto key={p.id} presupuesto={p} puedeEditar={puedeEditar} onBorrar={setABorrar} />)}
        </div>
      )}

      <DialogoConfirmar abierto={!!aBorrar} mensaje="¿Eliminar este presupuesto?" textoConfirmar="Eliminar"
        onConfirmar={confirmarBorrar} onCancelar={() => setABorrar(null)} />
    </div>
  );
}
