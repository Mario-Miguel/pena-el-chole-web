import { useMemo } from "react";
import { BarChart2 } from "lucide-react";
import { ProgressBar, StatusBadge, Section } from "@/shared/ui";
import { cn } from "@/lib/utils";
import { availability, occupancyTone } from "../../logic";
import type { Lottery, TicketBook } from "../../types";
import { LotteryStatusBadge } from "../StatusBadges";

/** Papeletas asignadas frente a las compradas, por campaña (solo las que tienen total). */
export function AvailabilitySummary({ loterias, talonarios }: { loterias: readonly Lottery[]; talonarios: readonly TicketBook[] }) {
  const filas = useMemo(() => availability(loterias, talonarios), [loterias, talonarios]);
  if (filas.length === 0) return null;

  return (
    <Section title={<span className="flex items-center gap-2"><BarChart2 className="h-4 w-4 text-brand" /> Disponibilidad de papeletas</span>}>
      <div className="space-y-4">
        {filas.map(f => (
          <div key={f.loteria.id}>
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-foreground">{f.loteria.nombre}</span>
                <LotteryStatusBadge estado={f.loteria.estado} />
                {f.sobrepasado && <StatusBadge tone="danger">⚠ Sobreasignado</StatusBadge>}
              </div>
              <span className="text-xs font-semibold text-muted-foreground">
                {f.asignadas}<span className="opacity-60">/{f.loteria.total_papeletas}</span>
              </span>
            </div>
            <ProgressBar pct={f.pct} tone={occupancyTone(f.pct, f.sobrepasado)} height="thick" />
            <div className="mt-0.5 flex justify-between text-[11px]">
              <span className={cn("font-semibold", f.sobrepasado ? "text-destructive" : "text-muted-foreground")}>
                {f.sobrepasado ? `⚠ ${Math.abs(f.disponibles)} papeletas de más asignadas` : `${f.disponibles} sin repartir`}
              </span>
              <span className="text-muted-foreground">{f.pct}% asignado</span>
            </div>
          </div>
        ))}
      </div>
    </Section>
  );
}
