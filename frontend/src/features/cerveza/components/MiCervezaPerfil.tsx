import { useMemo } from "react";
import { Beer, Clock, Wallet } from "lucide-react";
import type { Sesion } from "@/api/client";
import { BarraProgreso, Cargando, Estadistica, Seccion } from "@/shared/ui";
import { euros, fechaCorta } from "@/shared/lib/formato";
import { cn } from "@/lib/utils";
import { ConsumosCerveza, PagosCerveza, usePrecioCerveza } from "../api";
import { formatoImporte, sumarCuenta } from "../logica";

/** Resumen de la cuenta de cervezas de quien ha entrado (se usa en Perfil). */
export default function MiCervezaPerfil({ sesion }: { sesion: Sesion | null | undefined }) {
  const integranteId = sesion?.integranteId ?? null;
  const consumos = ConsumosCerveza.useLista({ filtro: { integrante_id: integranteId, archivado: false }, enabled: !!integranteId });
  // Todos los pagos (también los archivados) para el historial
  const pagos = PagosCerveza.useLista({ filtro: { integrante_id: integranteId }, enabled: !!integranteId });
  const { precio, isLoading: cargandoPrecio } = usePrecioCerveza();

  const historial = useMemo(() => {
    const t = (p: { fecha?: string | null; created_date: string }) => new Date(p.fecha || p.created_date).getTime();
    return [...(pagos.data ?? [])].sort((a, b) => t(b) - t(a));
  }, [pagos.data]);

  if (!integranteId) return null;
  if (consumos.isLoading || pagos.isLoading || cargandoPrecio) return <Cargando className="py-6" />;
  if (!consumos.data || !pagos.data) return null;

  const cuenta = sumarCuenta(consumos.data, pagos.data.filter(p => !p.archivado));
  const totalConsumo = cuenta.cervezas * precio;
  const pendiente = Math.max(0, totalConsumo - cuenta.pagado);
  const pct = totalConsumo > 0 ? Math.min(100, (cuenta.pagado / totalConsumo) * 100) : 100;

  return (
    <Seccion titulo={<span className="flex items-center gap-2 text-marca"><Beer className="h-4 w-4" /> Mi cuenta de cervezas</span>} className="mb-6">
      <div className="mb-4 grid grid-cols-3 gap-2">
        <Estadistica etiqueta="🍺 Cervezas" valor={cuenta.cervezas} tono="aviso" />
        <Estadistica etiqueta="Pagado" valor={euros(cuenta.pagado)} tono="exito" />
        <Estadistica etiqueta={pendiente > 0 ? "Pendiente" : "Al día"} valor={pendiente > 0 ? euros(pendiente) : "✅"} tono={pendiente > 0 ? "marca" : "exito"} />
      </div>

      {totalConsumo > 0 && (
        <div className="mb-4">
          <div className="mb-1 flex justify-between text-xs text-muted-foreground">
            <span>Progreso de pago</span><span>{Math.round(pct)}%</span>
          </div>
          <BarraProgreso pct={pct} tono={pct >= 100 ? "exito" : "marca"} />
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
                  <Wallet className="h-3 w-3 shrink-0 text-exito" />
                  <span className="shrink-0 text-muted-foreground">{fechaCorta(pago.fecha) || "—"}</span>
                  {pago.notas && <span className="truncate italic text-muted-foreground">{pago.notas}</span>}
                </div>
                <span className={cn("shrink-0 font-bold", pago.importe < 0 ? "text-aviso" : pago.archivado ? "text-muted-foreground" : "text-exito")}>
                  {formatoImporte(pago.importe)}{pago.archivado && pago.anio_archivo ? ` (${pago.anio_archivo})` : ""}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {historial.length === 0 && totalConsumo > 0 && (
        <p className="py-2 text-center text-xs text-muted-foreground">Sin pagos registrados aún</p>
      )}
    </Seccion>
  );
}
