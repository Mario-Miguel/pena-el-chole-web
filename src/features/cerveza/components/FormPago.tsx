import { Input } from "@/components/ui/input";
import { Campo, Segmentado } from "@/shared/ui";
import { euros } from "@/shared/lib/formato";
import { deudaCuenta } from "../logica";
import type { CuentaCerveza, ModoPago } from "../tipos";

export interface BorradorPago {
  modo: ModoPago;
  importe: string;
  notas: string;
}

interface FormPagoProps {
  cuenta: CuentaCerveza;
  precio: number;
  borrador: BorradorPago;
  onCambiar: (borrador: BorradorPago) => void;
}

const MODOS = [
  { valor: "sumar", etiqueta: "+ Añadir pago" },
  { valor: "restar", etiqueta: "− Descontar" },
  { valor: "set", etiqueta: "✎ Fijar" },
] as const;

const ETIQUETAS: Record<ModoPago, string> = {
  sumar: "Importe a añadir (€)",
  restar: "Importe a descontar (€)",
  set: "Establecer total pagado (€)",
};

/** Importe que se propone al elegir un modo. */
export function importeInicial(modo: ModoPago, cuenta: CuentaCerveza, precio: number): string {
  if (modo === "sumar") return deudaCuenta(cuenta, precio).toFixed(2);
  if (modo === "set") return cuenta.pagado.toFixed(2);
  return "";
}

/** Registrar un pago, un descuento o fijar lo pagado de una cuenta. */
export function FormPago({ cuenta, precio, borrador, onCambiar }: FormPagoProps) {
  const total = cuenta.cervezas * precio;

  return (
    <div className="space-y-4 pb-2">
      <div className="space-y-1 rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">
        <div className="flex justify-between"><span>Total consumo</span><span className="font-bold text-foreground">{euros(total)}</span></div>
        <div className="flex justify-between"><span>Ya pagado</span><span className="font-bold text-exito">{euros(cuenta.pagado)}</span></div>
        <div className="mt-1 flex justify-between border-t border-border pt-1">
          <span className="font-semibold">Pendiente</span>
          <span className="font-black text-marca">{euros(deudaCuenta(cuenta, precio))}</span>
        </div>
      </div>

      <Segmentado completo opciones={MODOS} valor={borrador.modo}
        onCambiar={modo => onCambiar({ ...borrador, modo, importe: importeInicial(modo, cuenta, precio) })}
        className="[&>button]:min-h-9" />

      <Campo etiqueta={ETIQUETAS[borrador.modo]} htmlFor="importe-pago">
        <Input id="importe-pago" type="number" inputMode="decimal" step="0.01" min="0" autoFocus
          value={borrador.importe} onChange={e => onCambiar({ ...borrador, importe: e.target.value })} />
      </Campo>

      <Campo etiqueta="Notas (opcional)" htmlFor="notas-pago">
        <Input id="notas-pago" placeholder="Ej: Pago en efectivo"
          value={borrador.notas} onChange={e => onCambiar({ ...borrador, notas: e.target.value })} />
      </Campo>
    </div>
  );
}
