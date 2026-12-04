import { CheckCircle2, Euro, Ticket, TrendingUp } from "lucide-react";
import { BarraProgreso, Estadistica, RejillaEstadisticas } from "@/shared/ui";
import { euros } from "@/shared/lib/formato";
import { cn } from "@/lib/utils";
import { beneficioPorPapeleta, porcentaje, precioPapeleta, tonoOcupacion } from "../../logica";
import type { Loteria } from "../../tipos";

interface ResumenPanelProps {
  loteria: Loteria;
  asignadas: number;
  vendidas: number;
}

/** Imagen, ocupación, cifras y desglose del precio de una lotería. */
export function ResumenPanel({ loteria, asignadas, vendidas }: ResumenPanelProps) {
  const limite = loteria.total_papeletas || 0;
  const sobrepasado = limite > 0 && asignadas > limite;
  const pct = porcentaje(asignadas, limite);
  const beneficio = beneficioPorPapeleta(loteria);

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
          <BarraProgreso pct={limite > 0 ? (asignadas / limite) * 100 : 0} tono={tonoOcupacion(pct, sobrepasado)} />
        </div>
      )}

      <RejillaEstadisticas>
        <Estadistica etiqueta="Asignadas" valor={asignadas} icono={Ticket} tono="neutro" />
        <Estadistica etiqueta="Vendidas" valor={vendidas} icono={TrendingUp} tono="info" />
        <Estadistica etiqueta="Recaudado" valor={euros(vendidas * precioPapeleta(loteria))} icono={Euro} tono="marca" />
        <Estadistica etiqueta="Beneficio peña" valor={euros(vendidas * beneficio)} icono={CheckCircle2} tono="exito" />
      </RejillaEstadisticas>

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
            <p className="font-black text-marca">{euros(beneficio)}</p>
            <p className="text-muted-foreground">Para la peña</p>
          </div>
        </div>
      )}
    </div>
  );
}
