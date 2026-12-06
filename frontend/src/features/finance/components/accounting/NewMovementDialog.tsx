import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field, ResponsiveDialog, FieldRow, SegmentedControl } from "@/shared/ui";
import { CashMovements } from "../../api";
import { categoryLabel } from "../../logic";
import type { MovementType } from "../../types";
import { notifyError } from "@/shared/lib/toasts";

const CATEGORIAS = ["cuota", "compra", "donacion", "subvencion", "evento", "deuda", "cerveza", "loteria", "ticket", "otros"];
const TIPOS = [
  { value: "ingreso", label: "↗ Ingreso" },
  { value: "gasto", label: "↙ Gasto" },
] as const;

interface Props {
  abierto: boolean;
  onCambiar: (abierto: boolean) => void;
}

/** Movimiento manual de Contabilidad: se guarda como MovimientoCaja con fuente "manual". */
export function NewMovementDialog({ abierto, onCambiar }: Props) {
  const [tipo, setTipo] = useState<MovementType>("ingreso");
  const [cantidad, setCantidad] = useState("");
  const [concepto, setConcepto] = useState("");
  const [categoria, setCategoria] = useState("otros");
  const [usuario, setUsuario] = useState("");
  const [fecha, setFecha] = useState(() => new Date().toISOString().slice(0, 10));
  const [notas, setNotas] = useState("");
  const crear = CashMovements.useCreate();

  const guardar = async () => {
    if (!concepto.trim() || !cantidad) return;
    try {
      await crear.mutateAsync({
        tipo,
        cantidad: parseFloat(cantidad) || 0,
        concepto: concepto.trim(),
        categoria,
        usuario: usuario.trim() || undefined,
        fecha,
        notas: notas.trim() || undefined,
        fuente: "manual",
      });
      setCantidad(""); setConcepto(""); setUsuario(""); setNotas("");
      onCambiar(false);
    } catch (e) {
      notifyError(e, "No se ha podido guardar el movimiento");
    }
  };

  return (
    <ResponsiveDialog open={abierto} onOpenChange={onCambiar} title="Nuevo movimiento" width="sm"
      footer={
        <Button onClick={guardar} disabled={!concepto.trim() || !cantidad || crear.isPending}>
          <Plus /> {crear.isPending ? "Guardando..." : "Añadir movimiento"}
        </Button>
      }>
      <div className="space-y-3">
        <SegmentedControl options={TIPOS} value={tipo} onChange={setTipo} fullWidth className="[&>button]:min-h-9" />
        <Field label="Concepto *" htmlFor="mov-concepto">
          <Input id="mov-concepto" autoFocus value={concepto} onChange={e => setConcepto(e.target.value)} placeholder="Ej: Compra de pintura" />
        </Field>
        <FieldRow>
          <Field label="Importe (€) *" htmlFor="mov-cantidad">
            <Input id="mov-cantidad" type="number" inputMode="decimal" step="0.01" value={cantidad}
              onChange={e => setCantidad(e.target.value)} placeholder="0.00" />
          </Field>
          <Field label="Fecha" htmlFor="mov-fecha">
            <Input id="mov-fecha" type="date" value={fecha} onChange={e => setFecha(e.target.value)} />
          </Field>
        </FieldRow>
        <FieldRow>
          <Field label="Categoría">
            <Select value={categoria} onValueChange={setCategoria}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {CATEGORIAS.map(c => <SelectItem key={c} value={c}>{categoryLabel(c)}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Usuario (opcional)" htmlFor="mov-usuario">
            <Input id="mov-usuario" value={usuario} onChange={e => setUsuario(e.target.value)} placeholder="Nombre" />
          </Field>
        </FieldRow>
        <Field label="Notas" htmlFor="mov-notas">
          <Textarea id="mov-notas" value={notas} onChange={e => setNotas(e.target.value)} rows={2} className="resize-none" />
        </Field>
      </div>
    </ResponsiveDialog>
  );
}
