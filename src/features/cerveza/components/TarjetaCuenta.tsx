import { useState } from "react";
import { Check, ChevronUp, Clock, Pencil, Plus } from "lucide-react";
import { euros, fechaCorta } from "@/shared/lib/formato";
import { cn } from "@/lib/utils";
import { BarraProgreso } from "@/shared/ui";
import { deudaCuenta, formatoImporte } from "../logica";
import type { CervezaPago, CuentaCerveza, ModoPago } from "../tipos";

interface TarjetaCuentaProps {
  cuenta: CuentaCerveza;
  precio: number;
  pagos: readonly CervezaPago[];
  puedeGestionar: boolean;
  onPago: (cuenta: CuentaCerveza, modo: ModoPago) => void;
}

/** Cuenta de una persona: total, pagado, deuda, barra y su historial de pagos. */
export function TarjetaCuenta({ cuenta, precio, pagos, puedeGestionar, onPago }: TarjetaCuentaProps) {
  const [historial, setHistorial] = useState(false);
  const total = cuenta.cervezas * precio;
  const deuda = deudaCuenta(cuenta, precio);
  const liquidado = deuda <= 0;
  const pct = total > 0 ? Math.min(100, (cuenta.pagado / total) * 100) : 100;
  const boton = "flex h-9 items-center justify-center gap-1 rounded-lg text-xs font-semibold transition-colors";

  return (
    <div className={cn("rounded-xl border", liquidado ? "border-exito/20 bg-exito/10" : "border-border bg-muted")}>
      <div className="px-3 py-3">
        <div className="flex items-start gap-2">
          {liquidado && <Check className="mt-0.5 h-4 w-4 shrink-0 text-exito" />}
          <div className="min-w-0 flex-1">
            <p className={cn("truncate text-sm font-semibold", liquidado ? "text-exito" : "text-foreground")}>{cuenta.nombre}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {cuenta.cervezas} 🍺 · Total: <b>{euros(total)}</b>
              {cuenta.pagado > 0 && <> · Pagado: <b className="text-exito">{euros(cuenta.pagado)}</b></>}
            </p>
          </div>
          {!liquidado && <span className="shrink-0 text-sm font-black text-marca">{euros(deuda)}</span>}
        </div>

        {total > 0 && (
          <BarraProgreso pct={pct} tono={liquidado ? "exito" : "marca"} alto="fina" className="mt-2 bg-border" />
        )}

        {(puedeGestionar || pagos.length > 0) && (
          <div className="mt-2 flex flex-wrap justify-end gap-1.5">
            {pagos.length > 0 && (
              <button type="button" onClick={() => setHistorial(v => !v)}
                className={cn(boton, "bg-card px-3 text-muted-foreground hover:text-foreground")}>
                {historial ? <ChevronUp className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />} Historial
              </button>
            )}
            {puedeGestionar && (
              <button type="button" onClick={() => onPago(cuenta, "set")} title="Corregir importe pagado"
                className={cn(boton, "bg-card px-3 text-muted-foreground hover:bg-info/10 hover:text-info")}>
                <Pencil className="h-3.5 w-3.5" /> Corregir
              </button>
            )}
            {puedeGestionar && !liquidado && (
              <button type="button" onClick={() => onPago(cuenta, "sumar")}
                className={cn(boton, "bg-primary px-3 text-primary-foreground hover:bg-primary/90")}>
                <Plus className="h-3.5 w-3.5" /> Pago
              </button>
            )}
          </div>
        )}
      </div>

      {historial && (
        <div className="space-y-1 border-t border-border px-3 pb-3 pt-2">
          <p className="mb-1.5 flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Clock className="h-3 w-3" /> Pagos registrados
          </p>
          {pagos.map(pago => (
            <div key={pago.id} className="flex items-center justify-between gap-2 rounded-lg bg-card px-3 py-1.5 text-xs">
              <div className="flex min-w-0 items-center gap-2">
                <span className="shrink-0 text-muted-foreground">{fechaCorta(pago.fecha) || "—"}</span>
                {pago.notas && <span className="truncate italic text-muted-foreground">{pago.notas}</span>}
              </div>
              <span className={cn("shrink-0 font-bold", pago.importe < 0 ? "text-aviso" : "text-exito")}>{formatoImporte(pago.importe)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
