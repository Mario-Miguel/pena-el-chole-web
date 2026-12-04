import { useMemo, useState } from "react";
import { CheckCircle2, Plus, TriangleAlert, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Campo, Cargando, DialogoConfirmar, ErrorCarga, Estadistica, RejillaEstadisticas } from "@/shared/ui";
import { euros } from "@/shared/lib/formato";
import { CARGOS_FINANZAS, usePermisos } from "@/shared/lib/permisos";
import { Cuotas, useCuotaMensual } from "../../api";
import { Integrantes } from "../../fuentes";
import { CUOTA_MENSUAL_POR_DEFECTO, integrantesConCuota, sumaImportes } from "../../logica";
import type { Cuota } from "../../tipos";
import { GrupoCuotas } from "./GrupoCuotas";
import MisMesesCuota from "./MisMesesCuota";
import { NuevaCuotaDialog } from "./NuevaCuotaDialog";
import { avisarError } from "@/shared/lib/avisos";

/**
 * Pestaña Cuotas de Finanzas (también en Gestión de cargos). Presidencia,
 * tesorero y admin ven y gestionan las de todos (crear, marcar pagadas,
 * borrar); el resto ve solo las suyas.
 */
export default function CuotasContent() {
  const { sesion, tieneCargo } = usePermisos();
  const puedeGestionar = tieneCargo(CARGOS_FINANZAS);
  const integrantesQ = Integrantes.useLista();
  const cuotasQ = Cuotas.useLista({ sort: "-created_date" });
  const { importe: cuotaMensual } = useCuotaMensual();
  const actualizar = Cuotas.useActualizar();
  const borrar = Cuotas.useBorrar();

  const [dialogo, setDialogo] = useState(false);
  const [claveDialogo, setClaveDialogo] = useState(0);
  const [aBorrar, setABorrar] = useState<Cuota | null>(null);
  const [ocupada, setOcupada] = useState<string | null>(null);
  // Integrante cuyos meses apunta tesorería; por defecto, quien ha entrado
  const [elegidoId, setElegidoId] = useState<string | null>(null);

  const integrantes = useMemo(() => integrantesConCuota(integrantesQ.data ?? []), [integrantesQ.data]);
  const cuotas = cuotasQ.data ?? [];
  const elegido = integrantes.find(i => i.id === (elegidoId ?? sesion?.integranteId)) ?? integrantes[0];
  const vista = puedeGestionar ? cuotas : cuotas.filter(c => c.integrante_id === sesion?.integranteId);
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

      {puedeGestionar ? (
        <div className="space-y-3">
          <Campo etiqueta="Apuntar los meses pagados de" htmlFor="cuotas-integrante">
            <Select value={elegido?.id ?? ""} onValueChange={setElegidoId}>
              <SelectTrigger id="cuotas-integrante"><SelectValue placeholder="Elige un integrante" /></SelectTrigger>
              <SelectContent>
                {integrantes.map(i => <SelectItem key={i.id} value={i.id}>{i.nombre}</SelectItem>)}
              </SelectContent>
            </Select>
          </Campo>
          {elegido && <MisMesesCuota key={elegido.id} integranteId={elegido.id} integranteNombre={elegido.nombre} gestion />}
        </div>
      ) : sesion?.integranteId && (
        <MisMesesCuota integranteId={sesion.integranteId} integranteNombre={sesion.nombre} />
      )}

      {!puedeGestionar && pendientes.length > 0 && (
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
      {!puedeGestionar && pendientes.length === 0 && (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-exito/30 bg-exito/10 px-4 py-4 font-bold text-exito">
          <CheckCircle2 className="h-5 w-5" /> Estás al día con todas tus cuotas
        </div>
      )}

      {puedeGestionar && (
        <div className="flex justify-end">
          <Button className="w-full sm:w-auto" onClick={() => { setClaveDialogo(k => k + 1); setDialogo(true); }}>
            <Plus /> Nueva cuota
          </Button>
        </div>
      )}

      <GrupoCuotas titulo="Pendientes" cuotas={pendientes} tono="destructive" abiertoInicial vacio="No hay cuotas pendientes"
        puedeGestionar={puedeGestionar} ocupada={ocupada} onAlternar={alternarPagada} onBorrar={setABorrar} />
      <GrupoCuotas titulo="Pagadas" cuotas={pagadas} tono="exito" abiertoInicial={false} vacio="Sin pagos registrados"
        puedeGestionar={puedeGestionar} ocupada={ocupada} onAlternar={alternarPagada} onBorrar={setABorrar} />

      {puedeGestionar && (
        <NuevaCuotaDialog key={claveDialogo} abierto={dialogo} onCambiar={setDialogo} integrantes={integrantes}
          importeInicial={cuotaMensual ?? CUOTA_MENSUAL_POR_DEFECTO} />
      )}
      <DialogoConfirmar abierto={!!aBorrar} mensaje="¿Eliminar esta cuota?" textoConfirmar="Eliminar"
        onConfirmar={confirmarBorrar} onCancelar={() => setABorrar(null)} />
    </div>
  );
}
