import { useMemo, useState } from "react";
import { AlertTriangle, Bell, CheckCircle2, ClipboardList, Euro, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ProgressBar, ConfirmDialog, Stat, EmptyState, StatusBadge, StatGrid, CollapsibleSection } from "@/shared/ui";
import { euros } from "@/shared/lib/format";
import { notify, useDeliverTicketBooks } from "../../api";
import {
  holderAmount, readyToDeliver, holderPending, percentage, activeRevenue, holdersSummary,
} from "../../logic";
import type { Lottery, TicketBook } from "../../types";
import { HoldersTable } from "./HoldersTable";
import { notifyError } from "@/shared/lib/toasts";

interface ManagementToolsProps {
  loterias: readonly Lottery[];
  talonarios: readonly TicketBook[];
}

type Confirmacion = "recordatorio" | "entregados" | null;

/**
 * Herramientas rápidas para la junta: quién tiene papeletas pendientes (y
 * recordárselo), quién debe entregar el dinero (y marcarlo) y una tabla de
 * estado por titular.
 */
export function ManagementTools({ loterias, talonarios }: ManagementToolsProps) {
  const [filtro, setFiltro] = useState("todas");
  const [confirmar, setConfirmar] = useState<Confirmacion>(null);
  const entregarVarios = useDeliverTicketBooks();

  const titulares = useMemo(() => {
    const ids = new Set((filtro === "todas" ? loterias : loterias.filter(l => l.id === filtro)).map(l => l.id));
    return holdersSummary(talonarios.filter(t => ids.has(t.loteria_id)));
  }, [loterias, talonarios, filtro]);
  const conPendientes = titulares.filter(s => holderPending(s) > 0);
  const listos = readyToDeliver(titulares);
  const recaudacion = useMemo(() => activeRevenue(loterias, talonarios), [loterias, talonarios]);

  const marcarEntregados = async () => {
    try {
      await entregarVarios.mutateAsync({ talonarios: listos.flatMap(s => s.talonarios), loterias });
      setConfirmar(null);
    } catch (err) {
      notifyError(err);
    }
  };

  const enviarRecordatorios = () => {
    conPendientes.forEach(s => notify(
      "🎫 Recuerda entregar el dinero de lotería",
      `Tienes ${holderPending(s)} papeletas pendientes de vender o devolver. Por favor, gestiona tu talonario cuanto antes.`,
    ));
    setConfirmar(null);
    toast.success("Recordatorios enviados");
  };

  return (
    <div className="space-y-3">
      <StatGrid>
        <Stat label="Sin vender todo" value={conPendientes.length} icon={AlertTriangle} tone={conPendientes.length > 0 ? "warning" : "success"} />
        <Stat label="Listos p/ entregar" value={listos.length} icon={CheckCircle2} tone="info" />
        <Stat label="Recaudado" value={euros(recaudacion.real)} icon={Euro} tone="brand" detail="Campañas activas" />
        <Stat label="Esperado" value={euros(recaudacion.esperada)} icon={TrendingUp} tone="neutral" detail="Campañas activas" />
      </StatGrid>

      <Select value={filtro} onValueChange={setFiltro}>
        <SelectTrigger aria-label="Filtrar por campaña"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="todas">Todas las campañas</SelectItem>
          {loterias.map(l => <SelectItem key={l.id} value={l.id}>{l.nombre}</SelectItem>)}
        </SelectContent>
      </Select>

      <CollapsibleSection defaultOpen icon={<AlertTriangle className="h-4 w-4 shrink-0 text-warning" />}
        title={<>Socios con papeletas pendientes
          {conPendientes.length > 0 && <StatusBadge tone="warning">{conPendientes.length}</StatusBadge>}</>}>
        {conPendientes.length === 0 ? (
          <EmptyState icon={CheckCircle2} title="¡Todos los socios han completado sus ventas!" className="py-6" />
        ) : (
          <>
            <div className="divide-y divide-border">
              {conPendientes.map(s => (
                <div key={s.clave} className="flex items-center justify-between gap-2 px-4 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">{s.nombre}</p>
                    <div className="mt-0.5 flex items-center gap-2">
                      <ProgressBar pct={percentage(s.totalVendido, s.totalAsignado)} height="thin" className="w-20" />
                      <span className="text-xs text-muted-foreground">{s.totalVendido}/{s.totalAsignado} vendidas</span>
                    </div>
                  </div>
                  <StatusBadge tone="warning">{holderPending(s)} pendientes</StatusBadge>
                </div>
              ))}
            </div>
            <div className="border-t border-border px-4 py-3">
              <Button variant="outline" className="w-full text-warning hover:text-warning" onClick={() => setConfirmar("recordatorio")}>
                <Bell /> Enviar recordatorio a todos ({conPendientes.length})
              </Button>
            </div>
          </>
        )}
      </CollapsibleSection>

      <CollapsibleSection icon={<Euro className="h-4 w-4 shrink-0 text-brand" />}
        title={<>Socios listos para entregar dinero
          {listos.length > 0 && <StatusBadge tone="success">{listos.length}</StatusBadge>}</>}>
        {listos.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-muted-foreground">No hay socios pendientes de entrega de dinero</p>
        ) : (
          <>
            <div className="divide-y divide-border">
              {listos.map(s => (
                <div key={s.clave} className="flex items-center justify-between gap-2 px-4 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{s.nombre}</p>
                    <p className="text-xs text-muted-foreground">{s.totalVendido} papeletas vendidas</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-black text-brand">{euros(holderAmount(s, loterias))}</p>
                    <StatusBadge tone="info">Pendiente entrega</StatusBadge>
                  </div>
                </div>
              ))}
            </div>
            <div className="border-t border-border px-4 py-3">
              <Button className="w-full" onClick={() => setConfirmar("entregados")} disabled={entregarVarios.isPending}>
                <CheckCircle2 /> {entregarVarios.isPending ? "Procesando..." : `Marcar todos como entregados (${listos.length})`}
              </Button>
            </div>
          </>
        )}
      </CollapsibleSection>

      <CollapsibleSection icon={<ClipboardList className="h-4 w-4 shrink-0 text-muted-foreground" />}
        title={<>Tabla de estado por socio</>}>
        <HoldersTable titulares={titulares} />
      </CollapsibleSection>

      <ConfirmDialog
        open={confirmar === "recordatorio"}
        message={`¿Enviar notificación de recordatorio a ${conPendientes.length} socio(s) con papeletas pendientes?`}
        confirmText="Enviar"
        variant="default"
        onConfirm={enviarRecordatorios}
        onCancel={() => setConfirmar(null)}
      />
      <ConfirmDialog
        open={confirmar === "entregados"}
        message={`¿Marcar ${listos.length} socio(s) que ya vendieron todo como entregados?`}
        confirmText="Marcar todos"
        variant="default"
        onConfirm={marcarEntregados}
        onCancel={() => setConfirmar(null)}
      />
    </div>
  );
}
