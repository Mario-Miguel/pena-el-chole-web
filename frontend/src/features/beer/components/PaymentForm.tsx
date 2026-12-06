import { Input } from "@/components/ui/input";
import { Field, SegmentedControl } from "@/shared/ui";
import { euros } from "@/shared/lib/format";
import { accountDebt } from "../logic";
import type { BeerAccount, PaymentMode } from "../types";

export interface PaymentDraft {
  modo: PaymentMode;
  importe: string;
  notas: string;
}

interface PaymentFormProps {
  cuenta: BeerAccount;
  precio: number;
  borrador: PaymentDraft;
  onCambiar: (borrador: PaymentDraft) => void;
}

const MODOS = [
  { value: "sumar", label: "+ Añadir pago" },
  { value: "restar", label: "− Descontar" },
  { value: "set", label: "✎ Fijar" },
] as const;

const ETIQUETAS: Record<PaymentMode, string> = {
  sumar: "Importe a añadir (€)",
  restar: "Importe a descontar (€)",
  set: "Establecer total pagado (€)",
};

/** Importe que se propone al elegir un modo. */
export function initialAmount(modo: PaymentMode, cuenta: BeerAccount, precio: number): string {
  if (modo === "sumar") return accountDebt(cuenta, precio).toFixed(2);
  if (modo === "set") return cuenta.pagado.toFixed(2);
  return "";
}

/** Registrar un pago, un descuento o fijar lo pagado de una cuenta. */
export function PaymentForm({ cuenta, precio, borrador, onCambiar }: PaymentFormProps) {
  const total = cuenta.cervezas * precio;

  return (
    <div className="space-y-4 pb-2">
      <div className="space-y-1 rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">
        <div className="flex justify-between"><span>Total consumo</span><span className="font-bold text-foreground">{euros(total)}</span></div>
        <div className="flex justify-between"><span>Ya pagado</span><span className="font-bold text-success">{euros(cuenta.pagado)}</span></div>
        <div className="mt-1 flex justify-between border-t border-border pt-1">
          <span className="font-semibold">Pendiente</span>
          <span className="font-black text-brand">{euros(accountDebt(cuenta, precio))}</span>
        </div>
      </div>

      <SegmentedControl fullWidth options={MODOS} value={borrador.modo}
        onChange={modo => onCambiar({ ...borrador, modo, importe: initialAmount(modo, cuenta, precio) })}
        className="[&>button]:min-h-9" />

      <Field label={ETIQUETAS[borrador.modo]} htmlFor="importe-pago">
        <Input id="importe-pago" type="number" inputMode="decimal" step="0.01" min="0" autoFocus
          value={borrador.importe} onChange={e => onCambiar({ ...borrador, importe: e.target.value })} />
      </Field>

      <Field label="Notas (opcional)" htmlFor="notas-pago">
        <Input id="notas-pago" placeholder="Ej: Pago en efectivo"
          value={borrador.notas} onChange={e => onCambiar({ ...borrador, notas: e.target.value })} />
      </Field>
    </div>
  );
}
