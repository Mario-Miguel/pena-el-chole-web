import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field, ResponsiveDialog, FieldRow } from "@/shared/ui";
import { CashMovements } from "../../api";
import { CASH_CATEGORIES, type CashCategory } from "../../logic";
import { notifyError } from "@/shared/lib/toasts";

const hoy = () => new Date().toISOString().split("T")[0];

interface Props {
  abierto: boolean;
  onCambiar: (abierto: boolean) => void;
}

/** Alta de un movimiento del libro de caja: cantidad con signo (+ ingreso / − gasto). */
export function NewCashMovementDialog({ abierto, onCambiar }: Props) {
  const [fecha, setFecha] = useState(hoy);
  const [categoria, setCategoria] = useState<CashCategory>("otros");
  const [concepto, setConcepto] = useState("");
  const [cantidad, setCantidad] = useState("");
  const crear = CashMovements.useCreate();

  const guardar = async () => {
    if (!concepto || !cantidad || !fecha) return;
    try {
      await crear.mutateAsync({ fecha, concepto, categoria, cantidad: parseFloat(cantidad) });
      setFecha(hoy()); setCategoria("otros"); setConcepto(""); setCantidad("");
      onCambiar(false);
    } catch (e) {
      notifyError(e, "No se ha podido guardar el movimiento");
    }
  };

  return (
    <ResponsiveDialog open={abierto} onOpenChange={onCambiar} title="Nuevo movimiento de caja" width="sm"
      footer={<>
        <Button variant="outline" onClick={() => onCambiar(false)}>Cancelar</Button>
        <Button onClick={guardar} disabled={!concepto || !cantidad || !fecha || crear.isPending}>
          {crear.isPending ? "Guardando..." : "Guardar"}
        </Button>
      </>}>
      <div className="space-y-3">
        <FieldRow>
          <Field label="Fecha" htmlFor="caja-fecha">
            <Input id="caja-fecha" type="date" value={fecha} onChange={e => setFecha(e.target.value)} />
          </Field>
          <Field label="Categoría">
            <Select value={categoria} onValueChange={v => setCategoria(v as CashCategory)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(CASH_CATEGORIES).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
        </FieldRow>
        <Field label="Concepto" htmlFor="caja-concepto">
          <Input id="caja-concepto" value={concepto} onChange={e => setConcepto(e.target.value)} placeholder="Concepto" />
        </Field>
        <Field label="Cantidad (€)" htmlFor="caja-cantidad" help="Positiva para ingresos, negativa para gastos.">
          <Input id="caja-cantidad" type="number" step="0.01" value={cantidad}
            onChange={e => setCantidad(e.target.value)} placeholder="Cantidad (+ ingreso / - gasto)" />
        </Field>
      </div>
    </ResponsiveDialog>
  );
}
