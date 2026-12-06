import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { euros } from "@/shared/lib/format";
import { groupByMember, sumAmounts } from "../../logic";
import type { Fee } from "../../types";
import { FeeRow } from "./FeeRow";

interface FeeGroupProps {
  titulo: string;
  cuotas: Fee[];
  tono: "exito" | "destructive";
  abiertoInicial: boolean;
  vacio: string;
  puedeGestionar: boolean;
  ocupada: string | null;
  onAlternar: (cuota: Fee) => void;
  onBorrar: (cuota: Fee) => void;
}

/**
 * Lista plegable de cuotas (pendientes o pagadas). Los gestores las ven
 * agrupadas por integrante con su total; el resto, solo las suyas.
 */
export function FeeGroup({ titulo, cuotas, tono, abiertoInicial, vacio, puedeGestionar, ocupada, onAlternar, onBorrar }: FeeGroupProps) {
  const [abierto, setAbierto] = useState(abiertoInicial);
  const fila = (c: Fee) => (
    <FeeRow key={c.id} cuota={c} puedeGestionar={puedeGestionar} ocupada={ocupada === c.id} onAlternar={onAlternar} onBorrar={onBorrar} />
  );

  return (
    <div>
      <button type="button" onClick={() => setAbierto(v => !v)} aria-expanded={abierto}
        className="mb-3 flex min-h-8 w-full items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-muted-foreground">
          <span className={cn("inline-block h-2 w-2 rounded-full", tono === "exito" ? "bg-success" : "bg-destructive")} />
          {titulo} ({cuotas.length})
        </h2>
        {abierto ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
      </button>

      {abierto && (
        cuotas.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">{vacio}</p>
        ) : puedeGestionar ? (
          <div className="space-y-2">
            {groupByMember(cuotas).map(([nombre, delIntegrante]) => (
              <div key={nombre} className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                <div className={cn("flex items-center justify-between border-b border-border px-4 py-3",
                  tono === "exito" ? "bg-success/10" : "bg-muted")}>
                  <span className="text-sm font-bold text-foreground">{nombre}</span>
                  <span className={cn("text-xs font-bold tabular-nums", tono === "exito" ? "text-success" : "text-destructive")}>
                    {euros(sumAmounts(delIntegrante))}
                  </span>
                </div>
                <div className="divide-y divide-border">{delIntegrante.map(fila)}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">{cuotas.map(fila)}</div>
        )
      )}
    </div>
  );
}
