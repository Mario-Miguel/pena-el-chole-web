import { useMemo } from "react";
import { Beer, Clock, Wallet } from "lucide-react";
import type { Session } from "@/api/client";
import { ProgressBar, Loading, Stat, Section } from "@/shared/ui";
import { euros, shortDate } from "@/shared/lib/format";
import { cn } from "@/lib/utils";
import { BeerConsumptions, BeerPayments, useBeerPrice } from "../api";
import { formatAmount, sumAccount } from "../logic";

/** Resumen de la cuenta de cervezas de quien ha entrado (se usa en Perfil). */
export default function MyBeerProfile({ sesion }: { sesion: Session | null | undefined }) {
  const integranteId = sesion?.integranteId ?? null;
  const consumos = BeerConsumptions.useList({ filter: { integrante_id: integranteId, archivado: false }, enabled: !!integranteId });
  // Todos los pagos (también los archivados) para el historial
  const pagos = BeerPayments.useList({ filter: { integrante_id: integranteId }, enabled: !!integranteId });
  const { precio, isLoading: cargandoPrecio } = useBeerPrice();

  const historial = useMemo(() => {
    const t = (p: { fecha?: string | null; created_date: string }) => new Date(p.fecha || p.created_date).getTime();
    return [...(pagos.data ?? [])].sort((a, b) => t(b) - t(a));
  }, [pagos.data]);

  if (!integranteId) return null;
  if (consumos.isLoading || pagos.isLoading || cargandoPrecio) return <Loading className="py-6" />;
  if (!consumos.data || !pagos.data) return null;

  const cuenta = sumAccount(consumos.data, pagos.data.filter(p => !p.archivado));
  const totalConsumo = cuenta.cervezas * precio;
  const pendiente = Math.max(0, totalConsumo - cuenta.pagado);
  const pct = totalConsumo > 0 ? Math.min(100, (cuenta.pagado / totalConsumo) * 100) : 100;

  return (
    <Section title={<span className="flex items-center gap-2 text-brand"><Beer className="h-4 w-4" /> Mi cuenta de cervezas</span>} className="mb-6">
      <div className="mb-4 grid grid-cols-3 gap-2">
        <Stat label="🍺 Cervezas" value={cuenta.cervezas} tone="warning" />
        <Stat label="Pagado" value={euros(cuenta.pagado)} tone="success" />
        <Stat label={pendiente > 0 ? "Pendiente" : "Al día"} value={pendiente > 0 ? euros(pendiente) : "✅"} tone={pendiente > 0 ? "brand" : "success"} />
      </div>

      {totalConsumo > 0 && (
        <div className="mb-4">
          <div className="mb-1 flex justify-between text-xs text-muted-foreground">
            <span>Progreso de pago</span><span>{Math.round(pct)}%</span>
          </div>
          <ProgressBar pct={pct} tone={pct >= 100 ? "success" : "brand"} />
        </div>
      )}

      {historial.length > 0 && (
        <div>
          <p className="mb-2 flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Clock className="h-3 w-3" /> Historial de pagos
          </p>
          <div className="max-h-40 space-y-1.5 overflow-y-auto">
            {historial.map(pago => (
              <div key={pago.id} className="flex items-center justify-between gap-2 rounded-lg bg-muted px-3 py-2 text-xs">
                <div className="flex min-w-0 items-center gap-2">
                  <Wallet className="h-3 w-3 shrink-0 text-success" />
                  <span className="shrink-0 text-muted-foreground">{shortDate(pago.fecha) || "—"}</span>
                  {pago.notas && <span className="truncate italic text-muted-foreground">{pago.notas}</span>}
                </div>
                <span className={cn("shrink-0 font-bold", pago.importe < 0 ? "text-warning" : pago.archivado ? "text-muted-foreground" : "text-success")}>
                  {formatAmount(pago.importe)}{pago.archivado && pago.anio_archivo ? ` (${pago.anio_archivo})` : ""}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {historial.length === 0 && totalConsumo > 0 && (
        <p className="py-2 text-center text-xs text-muted-foreground">Sin pagos registrados aún</p>
      )}
    </Section>
  );
}
