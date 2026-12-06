import { useState } from "react";
import { History } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loading, LoadError, EmptyState, StatusBadge, Section } from "@/shared/ui";
import { formatDate } from "@/shared/lib/format";
import { Deliveries } from "../../api";
import type { Lottery } from "../../types";

/** Registro de talonarios entregados (EntregaTalonario), los 200 más recientes. */
export function DeliveryHistory({ loterias }: { loterias: readonly Lottery[] }) {
  const [filtro, setFiltro] = useState("todas");
  const { data: entregas = [], isLoading, isError, error, refetch } = Deliveries.useList({ sort: "-fecha_entrega", limit: 200 });
  const filtradas = filtro === "todas" ? entregas : entregas.filter(e => e.loteria_id === filtro);

  return (
    <Section noPadding
      title={<span className="flex items-center gap-2"><History className="h-4 w-4 text-brand" /> Historial de entregas</span>}
      actions={
        <Select value={filtro} onValueChange={setFiltro}>
          <SelectTrigger className="h-8 w-auto max-w-56 text-xs" aria-label="Filtrar por campaña"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas las campañas</SelectItem>
            {loterias.map(l => <SelectItem key={l.id} value={l.id}>{l.nombre}</SelectItem>)}
          </SelectContent>
        </Select>
      }>
      {isLoading ? <Loading /> : isError ? <LoadError error={error} onRetry={() => refetch()} />
        : filtradas.length === 0 ? <EmptyState icon={History} title="No hay entregas registradas" />
          : (
            <div className="divide-y divide-border">
              {filtradas.map(e => (
                <div key={e.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{e.integrante_nombre}</p>
                    <p className="text-xs text-muted-foreground">
                      {e.loteria_nombre} · Nº {e.numeros_inicio}–{e.numeros_fin} · {e.cantidad_vendida}/{e.cantidad_asignada} vendidas
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <StatusBadge tone="success">✓ Entregado</StatusBadge>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{formatDate(e.fecha_entrega, "d MMM yyyy · HH:mm")}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
    </Section>
  );
}
