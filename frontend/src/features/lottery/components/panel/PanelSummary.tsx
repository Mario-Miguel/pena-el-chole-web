import { CheckCircle2, Euro, Ticket, TrendingUp } from "lucide-react";
import { ProgressBar, Stat, StatGrid } from "@/shared/ui";
import { euros } from "@/shared/lib/format";
import { cn } from "@/lib/utils";
import { profitPerSlip, percentage, slipPrice, occupancyTone } from "../../logic";
import type { Lottery } from "../../types";

interface PanelSummaryProps {
  loteria: Lottery;
  asignadas: number;
  vendidas: number;
}

/** Imagen, ocupación, cifras y desglose del precio de una lotería. */
export function PanelSummary({ loteria, asignadas, vendidas }: PanelSummaryProps) {
  const limite = loteria.total_papeletas || 0;
  const sobrepasado = limite > 0 && asignadas > limite;
  const pct = percentage(asignadas, limite);
  const beneficio = profitPerSlip(loteria);

  return (
    <div className="space-y-4">
      {loteria.imagen_papeleta_url && (
        <img src={loteria.imagen_papeleta_url} alt="Papeleta" className="max-h-28 rounded-xl border border-border object-contain" />
      )}

      {limite > 0 && (
        <div className="rounded-xl bg-muted p-3">
          <div className="mb-1.5 flex flex-wrap justify-between gap-1 text-xs">
            <span className="font-semibold text-muted-foreground">Papeletas asignadas</span>
            <span className={cn("font-bold", sobrepasado ? "text-destructive" : "text-foreground")}>
              {asignadas} / {limite}
              {sobrepasado ? " ⚠ Sobreasignado" : ` · ${Math.max(0, limite - asignadas)} disponibles`}
            </span>
          </div>
          <ProgressBar pct={limite > 0 ? (asignadas / limite) * 100 : 0} tone={occupancyTone(pct, sobrepasado)} />
        </div>
      )}

      <StatGrid>
        <Stat label="Asignadas" value={asignadas} icon={Ticket} tone="neutral" />
        <Stat label="Vendidas" value={vendidas} icon={TrendingUp} tone="info" />
        <Stat label="Recaudado" value={euros(vendidas * slipPrice(loteria))} icon={Euro} tone="brand" />
        <Stat label="Beneficio peña" value={euros(vendidas * beneficio)} icon={CheckCircle2} tone="success" />
      </StatGrid>

      {loteria.precio_carroza > 0 && (
        <div className="grid grid-cols-3 rounded-xl bg-primary/5 p-3 text-center text-xs">
          <div>
            <p className="font-black text-foreground">{euros(loteria.precio_participacion)}</p>
            <p className="text-muted-foreground">Precio papeleta</p>
          </div>
          <div>
            <p className="font-black text-muted-foreground">{euros(loteria.precio_carroza)}</p>
            <p className="text-muted-foreground">Se juega</p>
          </div>
          <div>
            <p className="font-black text-brand">{euros(beneficio)}</p>
            <p className="text-muted-foreground">Para la peña</p>
          </div>
        </div>
      )}
    </div>
  );
}
