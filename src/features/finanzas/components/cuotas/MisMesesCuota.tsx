import { useMemo, useState } from "react";
import { toast } from "sonner";
import { CalendarCheck, Check, ChevronLeft, ChevronRight } from "lucide-react";
import { Cargando, DialogoConfirmar, Seccion } from "@/shared/ui";
import { cn } from "@/lib/utils";
import { Cuotas, useCuotaMensual } from "../../api";
import { MESES, claveMes, conceptoMes, cuotasPorMes, formatoEuros, pagadasDelAnio } from "../../logica";
import type { Cuota } from "../../tipos";
import { avisarError } from "@/shared/lib/avisos";

interface MisMesesCuotaProps {
  integranteId: string;
  integranteNombre: string;
  /** Se llama tras marcar o desmarcar un mes. */
  onChange?: () => void;
  /**
   * Tesorería (presidencia, tesorero, admin) apuntando los meses de cualquier
   * integrante: puede quitar cualquier mes y marcar como pagado uno pendiente.
   */
  gestion?: boolean;
}

/**
 * Cuadrícula de 12 meses con las cuotas mensuales pagadas de un integrante.
 * Marcar crea una Cuota pagada con "mes"; desmarcar la borra.
 *
 * - Cada integrante marca sus meses (el backend pone la cuota mensual
 *   configurada) y solo puede quitar los que marcó él: los que apuntó
 *   tesorería se ven pagados pero no se pueden quitar aquí.
 * - Con `gestion`, tesorería marca y quita los de cualquiera, y un mes con una
 *   cuota pendiente se marca como pagado.
 */
export default function MisMesesCuota({ integranteId, integranteNombre, onChange, gestion = false }: MisMesesCuotaProps) {
  const [anio, setAnio] = useState(() => new Date().getFullYear());
  const [ocupado, setOcupado] = useState<string | null>(null); // mes que se está guardando
  const [quitar, setQuitar] = useState<Cuota | null>(null);
  const { data: cuotas = [], isLoading } = Cuotas.useLista({ filtro: { integrante_id: integranteId }, enabled: !!integranteId });
  const { importe } = useCuotaMensual();
  const crear = Cuotas.useCrear();
  const actualizar = Cuotas.useActualizar();
  const borrar = Cuotas.useBorrar();

  const porMes = useMemo(() => cuotasPorMes(cuotas), [cuotas]);
  const { pagadas, total } = useMemo(() => pagadasDelAnio(cuotas, anio), [cuotas, anio]);

  const guardar = async (mes: string, cuota: Cuota | undefined) => {
    setOcupado(mes);
    // Día de hoy ("2026-05-01"): el backend lo usa al apuntarlo tesorería
    const hoy = new Date().toISOString().slice(0, 10);
    try {
      if (cuota && !cuota.pagada) await actualizar.mutateAsync({ id: cuota.id, cambios: { pagada: true, fecha_pago: hoy } });
      else if (cuota) await borrar.mutateAsync(cuota.id);
      else await crear.mutateAsync({
        integrante_id: integranteId,
        integrante_nombre: integranteNombre,
        concepto: conceptoMes(mes),
        importe: importe ?? 0,
        pagada: true,
        fecha_pago: hoy,
        mes,
      });
      onChange?.();
    } catch (e) {
      avisarError(e, "No se ha podido guardar");
    }
    setOcupado(null);
  };

  const pulsar = (mes: string) => {
    const cuota = porMes[mes];
    if (gestion && cuota && !cuota.pagada) {
      void guardar(mes, cuota);
      return;
    }
    if (!gestion && cuota && cuota.created_by_id !== integranteId) {
      toast("Este mes lo apuntó tesorería", { description: "Habla con el tesorero si hay que cambiarlo." });
      return;
    }
    if (cuota) setQuitar(cuota);
    else void guardar(mes, undefined);
  };

  if (!integranteId) return null;

  const botonAnio = "flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted";

  return (
    <Seccion>
      <div className="mb-1 flex items-center justify-between">
        <p className="flex items-center gap-2 text-sm font-bold text-marca">
          <CalendarCheck className="h-4 w-4" /> {gestion ? `Cuotas mensuales de ${integranteNombre}` : "Mis cuotas mensuales"}
        </p>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => setAnio(a => a - 1)} className={botonAnio} aria-label="Año anterior">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="w-12 text-center text-sm font-bold text-foreground">{anio}</span>
          <button type="button" onClick={() => setAnio(a => a + 1)} className={botonAnio} aria-label="Año siguiente">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
      <p className="mb-4 text-xs text-muted-foreground">
        {gestion ? "Marca los meses que ha pagado" : "Marca los meses que ya has pagado"}
        {importe !== null ? ` (${formatoEuros(importe)} al mes)` : ""}.
      </p>

      {isLoading ? <Cargando className="py-6" /> : (
        <>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {MESES.map((nombre, i) => {
              const mes = claveMes(anio, i);
              const cuota = porMes[mes];
              const pagada = !!cuota?.pagada;
              const pendiente = !!cuota && !cuota.pagada;
              return (
                <button key={mes} type="button" onClick={() => pulsar(mes)} disabled={ocupado !== null || importe === null} aria-pressed={pagada}
                  className={cn("relative min-h-10 rounded-xl border-2 px-2 py-2.5 text-xs font-semibold transition-colors disabled:opacity-60",
                    pagada ? "border-exito bg-exito/10 text-exito"
                      : pendiente ? "border-destructive/40 bg-destructive/10 text-destructive"
                        : "border-border bg-card text-muted-foreground hover:border-primary/30")}>
                  {pagada && <Check className="absolute right-1 top-1 h-3.5 w-3.5" />}
                  {ocupado === mes ? "…" : nombre.slice(0, 3)}
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
            <span className="text-xs text-muted-foreground">
              Pagado en {anio}: {pagadas.length} {pagadas.length === 1 ? "mes" : "meses"}
            </span>
            <span className="text-sm font-black text-exito">{formatoEuros(total)}</span>
          </div>
        </>
      )}

      <DialogoConfirmar abierto={!!quitar} mensaje={quitar?.mes ? `¿Quitar ${conceptoMes(quitar.mes)}?` : ""} textoConfirmar="Quitar"
        onCancelar={() => setQuitar(null)}
        onConfirmar={() => { const c = quitar; setQuitar(null); if (c?.mes) void guardar(c.mes, c); }} />
    </Seccion>
  );
}
