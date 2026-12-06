import { useMemo, useState } from "react";
import { Archive, Beer, Package, Users, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Loading, ConfirmDialog, LoadError, Stat, Page, StatGrid, SegmentedControl } from "@/shared/ui";
import { usePermissions } from "@/shared/lib/permissions";
import { euros } from "@/shared/lib/format";
import { AppConfigs } from "@/api/config";
import { Members, UserSessions } from "@/features/members/api";
import {
  BeerConsumptions, useArchiveYear, useDeleteConsumptions,
  useOpenConsumptions, useSavePrice, useBatches, useOpenPayments, useBeerPrice, useRemoveConsumption,
} from "./api";
import {
  ARCHIVE_PREFIX, calculateAccounts, accountKey, consumptionToRemove, consumptionByType, readArchives,
  pendingToConsumptions, archiveSummary, batchTypes, lastTypeByAccount,
} from "./logic";
import type { BeerArchiveEntry as Archivo, BeerAccount } from "./types";
import { usePending } from "./usePending";
import { BeerArchive } from "./components/BeerArchive";
import { PendingBar } from "./components/PendingBar";
import { BeerAccounts } from "./components/BeerAccounts";
import { ArchiveDialog } from "./components/ArchiveDialog";
import { BeerInventory } from "./components/BeerInventory";
import { ConsumptionList } from "./components/ConsumptionList";
import { BeerPrice } from "./components/BeerPrice";
import { BeerRanking } from "./components/BeerRanking";
import { TypePicker } from "./components/TypePicker";
import { notifyFailure } from "@/shared/lib/toasts";

type Pestana = "consumo" | "inventario";
const PESTANAS = [
  { value: "consumo", label: <span className="flex items-center justify-center gap-2"><Users className="h-4 w-4" /> Consumo</span> },
  { value: "inventario", label: <span className="flex items-center justify-center gap-2"><Package className="h-4 w-4" /> Inventario</span> },
] as const;

type Confirmacion = { tipo: "limpiar"; cuenta: BeerAccount } | { tipo: "archivo"; archivo: Archivo };


export default function BeerPage() {
  const { sesion, esPresidencia } = usePermissions();
  const puedeArchivar = esPresidencia;
  const puedeVerCuentas = esPresidencia || !!sesion?.cargo;

  const integrantes = Members.useList();
  const sesiones = UserSessions.useList();
  const consumosQ = useOpenConsumptions();
  const pagosQ = useOpenPayments();
  const precioQ = useBeerPrice();
  const lotesQ = useBatches();
  const configs = AppConfigs.useList();

  const crearConsumos = BeerConsumptions.useBulkCreate();
  const quitarConsumo = useRemoveConsumption();
  const borrarConsumos = useDeleteConsumptions();
  const guardarPrecio = useSavePrice();
  const archivar = useArchiveYear();
  const borrarConfig = AppConfigs.useDelete();

  const [pestana, setPestana] = useState<Pestana>("consumo");
  const [cuentasAbierto, setCuentasAbierto] = useState(false);
  const [archivarAbierto, setArchivarAbierto] = useState(false);
  const [selector, setSelector] = useState<BeerAccount | null>(null);
  const [confirmacion, setConfirmacion] = useState<Confirmacion | null>(null);
  const pend = usePending();

  const consumos = useMemo(() => consumosQ.data ?? [], [consumosQ.data]);
  const pagos = useMemo(() => pagosQ.data ?? [], [pagosQ.data]);
  const precio = precioQ.precio;
  const cuentas = useMemo(() => calculateAccounts(integrantes.data ?? [], consumos, pagos), [integrantes.data, consumos, pagos]);
  const porTipo = useMemo(() => consumptionByType(consumos), [consumos]);
  const ultimoTipo = useMemo(() => lastTypeByAccount(consumos), [consumos]);
  const tipos = useMemo(() => batchTypes(lotesQ.data ?? []), [lotesQ.data]);
  const archivos = useMemo(() => readArchives(configs.data ?? []), [configs.data]);
  const avatarPorIntegrante = useMemo(
    () => new Map((sesiones.data ?? []).map(s => [s.integrante_id, s.avatar_url || null])), [sesiones.data]);
  const totalCervezas = cuentas.reduce((s, c) => s + c.cervezas, 0);

  // ── Apuntar ──
  const sumar = (c: BeerAccount) => (tipos.length > 0 ? setSelector(c) : pend.anadir(c.id, null));
  const restar = (c: BeerAccount) => {
    if ((pend.pendientes[c.id]?.length ?? 0) > 0) return pend.quitar(c.id);
    // Con datos viejos, un doble toque quitaría dos veces el mismo consumo.
    if (quitarConsumo.isPending) return;
    const consumo = consumptionToRemove(consumos, c.id, ultimoTipo[c.id] ?? null);
    if (consumo) quitarConsumo.mutate(consumo, { onError: e => notifyFailure(e) });
  };
  const limpiar = (c: BeerAccount) => {
    if ((pend.pendientes[c.id]?.length ?? 0) > 0) pend.limpiar(c.id);
    else if (c.cervezas > 0) setConfirmacion({ tipo: "limpiar", cuenta: c });
  };
  const guardarPendientes = async () => {
    const nuevos = pendingToConsumptions(pend.pendientes);
    if (nuevos.length === 0) return;
    try {
      await crearConsumos.mutateAsync(nuevos);
      pend.vaciar();
    } catch (e) { notifyFailure(e); }
  };

  const confirmar = async () => {
    const c = confirmacion;
    setConfirmacion(null);
    if (!c) return;
    try {
      if (c.tipo === "limpiar") {
        await borrarConsumos.mutateAsync(consumos.filter(x => accountKey(x.integrante_id) === c.cuenta.id).map(x => x.id));
      } else {
        await borrarConfig.mutateAsync(c.archivo.id);
      }
    } catch (e) { notifyFailure(e); }
  };

  const archivarAnio = async (anio: number) => {
    if (!puedeArchivar) return;
    try {
      await archivar.mutateAsync({
        anio,
        claveArchivo: `${ARCHIVE_PREFIX}${anio}_${Date.now()}`,
        valorArchivo: JSON.stringify(archiveSummary(anio, cuentas, pagos, precio)),
        consumos,
        pagos,
      });
      setArchivarAbierto(false);
    } catch (e) { notifyFailure(e); }
  };

  const principales = [integrantes, consumosQ, pagosQ, precioQ];
  const cargando = principales.some(q => q.isLoading);
  const fallo = principales.find(q => q.isError);

  return (
    <Page title="La despensa de Simón 🍺" description="Control de consumo de la peña" icon={Beer} help="cerveza" width="md">
      {cargando ? <Loading /> : fallo ? (
        <LoadError error={fallo.error} onRetry={() => principales.forEach(q => void q.refetch())} />
      ) : (<>
        <BeerPrice precio={precio}
          onGuardar={puedeArchivar ? v => guardarPrecio.mutate(v, { onError: e => notifyFailure(e) }) : null} />

        <SegmentedControl fullWidth options={PESTANAS} value={pestana} onChange={setPestana}
          className="rounded-xl [&>button]:min-h-10 [&>button]:text-sm" />

        {pestana === "consumo" ? (<>
          <StatGrid className="lg:grid-cols-2">
            <Stat label="Cervezas total" value={totalCervezas} icon={Beer} tone="neutral" />
            <Stat label="Recaudación total" value={euros(totalCervezas * precio)} icon={Wallet} />
          </StatGrid>

          {(puedeVerCuentas || puedeArchivar) && (
            <div className="flex gap-2 [&>*]:flex-1">
              {puedeVerCuentas && <Button variant="outline" onClick={() => setCuentasAbierto(true)}><Wallet /> Cuentas</Button>}
              {puedeArchivar && <Button variant="outline" onClick={() => setArchivarAbierto(true)}><Archive /> Archivar</Button>}
            </div>
          )}

          <ConsumptionList cuentas={cuentas} precio={precio} pendientes={pend.pendientes}
            avatarDe={c => (c.integranteId ? avatarPorIntegrante.get(c.integranteId) ?? null : null)}
            onSumar={sumar} onRestar={restar} onLimpiar={limpiar} />

          <BeerRanking cuentas={cuentas} />

          <BeerArchive archivos={archivos} puedeBorrar={puedeArchivar}
            onBorrar={archivo => setConfirmacion({ tipo: "archivo", archivo })} />

          <PendingBar total={pend.total} precio={precio} guardando={crearConsumos.isPending} onGuardar={guardarPendientes} />
          {pend.total > 0 && <div className="h-20" aria-hidden />}
        </>) : (
          <BeerInventory puedeGestionar={puedeArchivar} consumoPorTipo={porTipo} />
        )}
      </>)}

      <TypePicker nombre={selector?.nombre ?? null} tipos={tipos} ultimoTipo={selector ? ultimoTipo[selector.id] ?? null : null}
        pendientes={selector ? pend.pendientes[selector.id] ?? [] : []}
        onElegir={tipo => selector && pend.anadir(selector.id, tipo)} onCerrar={() => setSelector(null)} />

      <BeerAccounts abierto={cuentasAbierto} onCambiar={setCuentasAbierto} cuentas={cuentas} pagos={pagos}
        precio={precio} puedeGestionar={puedeArchivar} />

      <ArchiveDialog abierto={archivarAbierto} onCambiar={setArchivarAbierto} totalCervezas={totalCervezas}
        archivando={archivar.isPending} onArchivar={archivarAnio} />

      <ConfirmDialog
        open={confirmacion !== null}
        message={confirmacion?.tipo === "limpiar"
          ? `¿Borrar las ${confirmacion.cuenta.cervezas} cervezas de ${confirmacion.cuenta.nombre}?`
          : "¿Eliminar este archivo? No se puede deshacer."}
        onConfirm={confirmar}
        onCancel={() => setConfirmacion(null)}
      />
    </Page>
  );
}
