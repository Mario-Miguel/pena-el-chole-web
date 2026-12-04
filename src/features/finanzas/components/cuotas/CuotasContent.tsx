import { useMemo, useState } from "react";
import { CheckCircle2, Plus, TriangleAlert, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Cargando, DialogoConfirmar, ErrorCarga, Estadistica, RejillaEstadisticas } from "@/shared/ui";
import { euros } from "@/shared/lib/formato";
import { usePermisos } from "@/shared/lib/permisos";
import { Cuotas, useCuotaMensual } from "../../api";
import { Integrantes } from "../../fuentes";
import { CUOTA_MENSUAL_POR_DEFECTO, integrantesConCuota, sumaImportes } from "../../logica";
import type { Cuota } from "../../tipos";
import { GrupoCuotas } from "./GrupoCuotas";
import MisMesesCuota from "./MisMesesCuota";
import { NuevaCuotaDialog } from "./NuevaCuotaDialog";
import { avisarError } from "@/shared/lib/avisos";

/**
 * Pestaña Cuotas de Finanzas (también en Gestión de cargos). Presidencia y
 * admin ven y gestionan todas; el resto ve solo las suyas.
 */
export default function CuotasContent() {
  const { sesion, esPresidencia: esAdmin } = usePermisos();
  const integrantesQ = Integrantes.useLista();
  const cuotasQ = Cuotas.useLista({ sort: "-created_date" });
  const { importe: cuotaMensual } = useCuotaMensual();
  const actualizar = Cuotas.useActualizar();
  const borrar = Cuotas.useBorrar();

  const [dialogo, setDialogo] = useState(false);
  const [claveDialogo, setClaveDialogo] = useState(0);
  const [aBorrar, setABorrar] = useState<Cuota | null>(null);
  const [ocupada, setOcupada] = useState<string | null>(null);

  const integrantes = useMemo(() => integrantesConCuota(integrantesQ.data ?? []), [integrantesQ.data]);
  const cuotas = cuotasQ.data ?? [];
  const vista = esAdmin ? cuotas : cuotas.filter(c => c.integrante_id === sesion?.integranteId);
  const pendientes = vista.filter(c => !c.pagada);
  const pagadas = vista.filter(c => c.pagada);

  const alternarPagada = async (cuota: Cuota) => {
    setOcupada(cuota.id);
    try {
      await actualizar.mutateAsync({
        id: cuota.id,
        cambios: { pagada: !cuota.pagada, fecha_pago: !cuota.pagada ? new Date().toISOString() : null },
      });
    } catch (e) {
      avisarError(e, "No se ha podido actualizar la cuota");
    }
    setOcupada(null);
  };

  const confirmarBorrar = async () => {
    const cuota = aBorrar;
    setABorrar(null);
    if (!cuota) return;
    try {
      await borrar.mutateAsync(cuota.id);
    } catch (e) {
      avisarError(e, "No se ha podido eliminar la cuota");
    }
  };

  if (cuotasQ.isLoading || integrantesQ.isLoading) return <Cargando />;
  if (cuotasQ.isError) return <ErrorCarga error={cuotasQ.error} onReintentar={() => void cuotasQ.refetch()} />;

  return (
    <div className="space-y-5">
      <RejillaEstadisticas className="lg:grid-cols-2">
        <Estadistica etiqueta="Pendiente" valor={euros(sumaImportes(pendientes))} tono="peligro" icono={TriangleAlert} />
        <Estadistica etiqueta="Pagado" valor={euros(sumaImportes(pagadas))} tono="exito" icono={Wallet} />
      </RejillaEstadisticas>

      {sesion?.integranteId && (
        <MisMesesCuota integranteId={sesion.integranteId} integranteNombre={sesion.nombre} />
      )}

      {!esAdmin && pendientes.length > 0 && (
        <div className="rounded-2xl border border-aviso/30 bg-aviso/10 px-4 py-4">
          <p className="mb-1 flex items-center gap-2 text-sm font-bold text-aviso">
            <TriangleAlert className="h-4 w-4" />
            Tienes {pendientes.length} cuota{pendientes.length > 1 ? "s" : ""} pendiente{pendientes.length > 1 ? "s" : ""}
          </p>
          <ul className="mt-2 space-y-1">
            {pendientes.map(c => (
              <li key={c.id} className="flex items-center justify-between gap-2 text-sm">
                <span className="text-foreground">{c.concepto}</span>
                <span className="font-bold tabular-nums text-aviso">{euros(c.importe)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {!esAdmin && pendientes.length === 0 && (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-exito/30 bg-exito/10 px-4 py-4 font-bold text-exito">
          <CheckCircle2 className="h-5 w-5" /> Estás al día con todas tus cuotas
        </div>
      )}

      {esAdmin && (
        <div className="flex justify-end">
          <Button className="w-full sm:w-auto" onClick={() => { setClaveDialogo(k => k + 1); setDialogo(true); }}>
            <Plus /> Nueva cuota
          </Button>
        </div>
      )}

      <GrupoCuotas titulo="Pendientes" cuotas={pendientes} tono="destructive" abiertoInicial vacio="No hay cuotas pendientes"
        esAdmin={esAdmin} ocupada={ocupada} onAlternar={alternarPagada} onBorrar={setABorrar} />
      <GrupoCuotas titulo="Pagadas" cuotas={pagadas} tono="exito" abiertoInicial={false} vacio="Sin pagos registrados"
        esAdmin={esAdmin} ocupada={ocupada} onAlternar={alternarPagada} onBorrar={setABorrar} />

      {esAdmin && (
        <NuevaCuotaDialog key={claveDialogo} abierto={dialogo} onCambiar={setDialogo} integrantes={integrantes}
          importeInicial={cuotaMensual ?? CUOTA_MENSUAL_POR_DEFECTO} />
      )}
      <DialogoConfirmar abierto={!!aBorrar} mensaje="¿Eliminar esta cuota?" textoConfirmar="Eliminar"
        onConfirmar={confirmarBorrar} onCancelar={() => setABorrar(null)} />
    </div>
  );
}
