import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import UnderConstruction from "@/components/shared/UnderConstruction";
import { Loading, LoadError, Stat, EmptyState } from "@/shared/ui";
import { Fees } from "@/features/finance/api";
import { Members } from "../api";
import type { Fee } from "@/features/finance/types";
import { CATEGORIES, nameMatches, feesByMember, todayISO, byName, feeSummary } from "../logic";
import { NewPartnerDialog } from "./NewPartnerDialog";
import { PartnerCard } from "./PartnerCard";
import { notifyFailure } from "@/shared/lib/toasts";

const TODAS = "todas";

/** Miembros y sus cuotas (panel de cargos y administración). */
export function PartnersManager() {
  return (
    <UnderConstruction entidades={["Cuota"]} titulo={undefined} compacto={false}>
      <ContenidoGestionSocios />
    </UnderConstruction>
  );
}

function ContenidoGestionSocios() {
  const integrantesQ = Members.useList();
  const cuotasQ = Fees.useList();
  const actualizarCuota = Fees.useUpdate();

  const [busqueda, setBusqueda] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState(TODAS);
  const [nuevoAbierto, setNuevoAbierto] = useState(false);
  const [abiertos, setAbiertos] = useState<Record<string, boolean>>({});

  const integrantes = useMemo(() => [...(integrantesQ.data ?? [])].sort(byName), [integrantesQ.data]);
  const cuotas = useMemo(() => cuotasQ.data ?? [], [cuotasQ.data]);
  const cuotasDe = useMemo(() => feesByMember(cuotas), [cuotas]);
  const resumen = feeSummary(integrantes.length, cuotas);
  const filtrados = integrantes.filter(i =>
    nameMatches(i, busqueda) && (filtroCategoria === TODAS || i.categoria === filtroCategoria));

  const cambiarPago = async (cuota: Fee) => {
    try {
      await actualizarCuota.mutateAsync({
        id: cuota.id,
        changes: { pagada: !cuota.pagada, fecha_pago: !cuota.pagada ? todayISO() : "" },
      });
    } catch (e) {
      notifyFailure(e, "No se pudo actualizar la cuota");
    }
  };

  if (integrantesQ.isLoading || cuotasQ.isLoading) return <Loading />;
  if (integrantesQ.isError || cuotasQ.isError) {
    return <LoadError error={integrantesQ.error ?? cuotasQ.error}
      onRetry={() => { void integrantesQ.refetch(); void cuotasQ.refetch(); }} />;
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2 md:gap-3">
        <Stat label="Miembros" value={resumen.total} />
        <Stat label="Cuotas al día" value={resumen.alDia} tone="success" />
        <Stat label="Pendientes" value={resumen.pendientes} tone="danger" />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[10rem] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Buscar socio…"
            className="pl-9" aria-label="Buscar socio" />
        </div>
        <Select value={filtroCategoria} onValueChange={setFiltroCategoria}>
          <SelectTrigger className="w-auto min-w-[8rem] flex-1 sm:flex-none" aria-label="Filtrar por categoría">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TODAS}>Todas</SelectItem>
            {CATEGORIES.map(c => <SelectItem key={c.clave} value={c.clave}>{c.etiqueta}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button onClick={() => setNuevoAbierto(true)} className="flex-1 sm:flex-none">
          <Plus className="h-4 w-4" /> Añadir
        </Button>
      </div>

      <div className="space-y-2">
        {filtrados.length === 0 && <EmptyState title="Sin resultados" />}
        {filtrados.map(i => (
          <PartnerCard key={i.id} integrante={i} cuotas={cuotasDe.get(i.id) ?? []}
            abierta={!!abiertos[i.id]}
            onAlternar={() => setAbiertos(a => ({ ...a, [i.id]: !a[i.id] }))}
            onCambiarPago={c => void cambiarPago(c)} />
        ))}
      </div>

      <NewPartnerDialog abierto={nuevoAbierto} onCerrar={() => setNuevoAbierto(false)} />
    </div>
  );
}
