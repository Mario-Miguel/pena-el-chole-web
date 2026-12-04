import { useMemo } from "react";
import { BarChart2 } from "lucide-react";
import { BarraProgreso, Insignia, Seccion } from "@/shared/ui";
import { cn } from "@/lib/utils";
import { disponibilidad, tonoOcupacion } from "../../logica";
import type { Loteria, TalonarioLoteria } from "../../tipos";
import { InsigniaEstadoLoteria } from "../InsigniaEstado";

/** Papeletas asignadas frente a las compradas, por campaña (solo las que tienen total). */
export function ResumenDisponibilidad({ loterias, talonarios }: { loterias: readonly Loteria[]; talonarios: readonly TalonarioLoteria[] }) {
  const filas = useMemo(() => disponibilidad(loterias, talonarios), [loterias, talonarios]);
  if (filas.length === 0) return null;

  return (
    <Seccion titulo={<span className="flex items-center gap-2"><BarChart2 className="h-4 w-4 text-marca" /> Disponibilidad de papeletas</span>}>
      <div className="space-y-4">
        {filas.map(f => (
          <div key={f.loteria.id}>
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-foreground">{f.loteria.nombre}</span>
                <InsigniaEstadoLoteria estado={f.loteria.estado} />
                {f.sobrepasado && <Insignia tono="peligro">⚠ Sobreasignado</Insignia>}
              </div>
              <span className="text-xs font-semibold text-muted-foreground">
                {f.asignadas}<span className="opacity-60">/{f.loteria.total_papeletas}</span>
              </span>
            </div>
            <BarraProgreso pct={f.pct} tono={tonoOcupacion(f.pct, f.sobrepasado)} alto="gruesa" />
            <div className="mt-0.5 flex justify-between text-[11px]">
              <span className={cn("font-semibold", f.sobrepasado ? "text-destructive" : "text-muted-foreground")}>
                {f.sobrepasado ? `⚠ ${Math.abs(f.disponibles)} papeletas de más asignadas` : `${f.disponibles} sin repartir`}
              </span>
              <span className="text-muted-foreground">{f.pct}% asignado</span>
            </div>
          </div>
        ))}
      </div>
    </Seccion>
  );
}
