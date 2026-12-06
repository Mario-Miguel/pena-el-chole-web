import { useMemo, useState } from "react";
import { CheckCircle2, Plus, TriangleAlert, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field, Loading, ConfirmDialog, LoadError, Stat, StatGrid } from "@/shared/ui";
import { euros } from "@/shared/lib/format";
import { FINANCE_ROLES, usePermissions } from "@/shared/lib/permissions";
import { Fees, useMonthlyFee } from "../../api";
import { Members } from "../../sources";
import { DEFAULT_MONTHLY_FEE, membersWithFee, sumAmounts } from "../../logic";
import type { Fee } from "../../types";
import { FeeGroup } from "./FeeGroup";
import MyFeeMonths from "./MyFeeMonths";
import { NewFeeDialog } from "./NewFeeDialog";
import { notifyError } from "@/shared/lib/toasts";

/**
 * Pestaña Cuotas de Finanzas (también en Gestión de cargos). Presidencia,
 * tesorero y admin ven y gestionan las de todos (crear, marcar pagadas,
 * borrar); el resto ve solo las suyas.
 */
export default function FeesContent() {
  const { sesion, tieneCargo } = usePermissions();
  const puedeGestionar = tieneCargo(FINANCE_ROLES);
  const integrantesQ = Members.useList();
  const cuotasQ = Fees.useList({ sort: "-created_date" });
  const { importe: cuotaMensual } = useMonthlyFee();
  const actualizar = Fees.useUpdate();
  const borrar = Fees.useDelete();

  const [dialogo, setDialogo] = useState(false);
  const [claveDialogo, setClaveDialogo] = useState(0);
  const [aBorrar, setABorrar] = useState<Fee | null>(null);
  const [ocupada, setOcupada] = useState<string | null>(null);
  // Integrante cuyos meses apunta tesorería; por defecto, quien ha entrado
  const [elegidoId, setElegidoId] = useState<string | null>(null);

  const integrantes = useMemo(() => membersWithFee(integrantesQ.data ?? []), [integrantesQ.data]);
  const cuotas = cuotasQ.data ?? [];
  const elegido = integrantes.find(i => i.id === (elegidoId ?? sesion?.integranteId)) ?? integrantes[0];
  const vista = puedeGestionar ? cuotas : cuotas.filter(c => c.integrante_id === sesion?.integranteId);
  const pendientes = vista.filter(c => !c.pagada);
  const pagadas = vista.filter(c => c.pagada);

  const alternarPagada = async (cuota: Fee) => {
    setOcupada(cuota.id);
    try {
      await actualizar.mutateAsync({
        id: cuota.id,
        changes: { pagada: !cuota.pagada, fecha_pago: !cuota.pagada ? new Date().toISOString() : null },
      });
    } catch (e) {
      notifyError(e, "No se ha podido actualizar la cuota");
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
      notifyError(e, "No se ha podido eliminar la cuota");
    }
  };

  if (cuotasQ.isLoading || integrantesQ.isLoading) return <Loading />;
  if (cuotasQ.isError) return <LoadError error={cuotasQ.error} onRetry={() => void cuotasQ.refetch()} />;

  return (
    <div className="space-y-5">
      <StatGrid className="lg:grid-cols-2">
        <Stat label="Pendiente" value={euros(sumAmounts(pendientes))} tone="danger" icon={TriangleAlert} />
        <Stat label="Pagado" value={euros(sumAmounts(pagadas))} tone="success" icon={Wallet} />
      </StatGrid>

      {puedeGestionar ? (
        <div className="space-y-3">
          <Field label="Apuntar los meses pagados de" htmlFor="cuotas-integrante">
            <Select value={elegido?.id ?? ""} onValueChange={setElegidoId}>
              <SelectTrigger id="cuotas-integrante"><SelectValue placeholder="Elige un integrante" /></SelectTrigger>
              <SelectContent>
                {integrantes.map(i => <SelectItem key={i.id} value={i.id}>{i.nombre}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          {elegido && <MyFeeMonths key={elegido.id} integranteId={elegido.id} integranteNombre={elegido.nombre} gestion />}
        </div>
      ) : sesion?.integranteId && (
        <MyFeeMonths integranteId={sesion.integranteId} integranteNombre={sesion.nombre} />
      )}

      {!puedeGestionar && pendientes.length > 0 && (
        <div className="rounded-2xl border border-warning/30 bg-warning/10 px-4 py-4">
          <p className="mb-1 flex items-center gap-2 text-sm font-bold text-warning">
            <TriangleAlert className="h-4 w-4" />
            Tienes {pendientes.length} cuota{pendientes.length > 1 ? "s" : ""} pendiente{pendientes.length > 1 ? "s" : ""}
          </p>
          <ul className="mt-2 space-y-1">
            {pendientes.map(c => (
              <li key={c.id} className="flex items-center justify-between gap-2 text-sm">
                <span className="text-foreground">{c.concepto}</span>
                <span className="font-bold tabular-nums text-warning">{euros(c.importe)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {!puedeGestionar && pendientes.length === 0 && (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-success/30 bg-success/10 px-4 py-4 font-bold text-success">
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

      <FeeGroup titulo="Pendientes" cuotas={pendientes} tono="destructive" abiertoInicial vacio="No hay cuotas pendientes"
        puedeGestionar={puedeGestionar} ocupada={ocupada} onAlternar={alternarPagada} onBorrar={setABorrar} />
      <FeeGroup titulo="Pagadas" cuotas={pagadas} tono="exito" abiertoInicial={false} vacio="Sin pagos registrados"
        puedeGestionar={puedeGestionar} ocupada={ocupada} onAlternar={alternarPagada} onBorrar={setABorrar} />

      {puedeGestionar && (
        <NewFeeDialog key={claveDialogo} abierto={dialogo} onCambiar={setDialogo} integrantes={integrantes}
          importeInicial={cuotaMensual ?? DEFAULT_MONTHLY_FEE} />
      )}
      <ConfirmDialog open={!!aBorrar} message="¿Eliminar esta cuota?" confirmText="Eliminar"
        onConfirm={confirmarBorrar} onCancel={() => setABorrar(null)} />
    </div>
  );
}
