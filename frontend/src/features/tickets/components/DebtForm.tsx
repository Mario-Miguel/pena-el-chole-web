import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, ResponsiveDialog, FieldRow, Selector } from "@/shared/ui";
import { toNumber } from "@/shared/lib/format";
import { SupplierDebts } from "../api";
import type { Supplier } from "../types";

// La deuda solo guarda proveedor_id: el proveedor se elige del catálogo
// ("Tiendas / Proveedores") y no se puede escribir a mano.
const VACIO = { proveedor_id: "", concepto: "", importe: "", fecha_vencimiento: "", notas: "" };

interface DebtFormProps {
  proveedores: readonly Supplier[];
  onCerrar: () => void;
}

export function DebtForm({ proveedores, onCerrar }: DebtFormProps) {
  const [form, setForm] = useState(VACIO);
  const [error, setError] = useState("");
  const crear = SupplierDebts.useCreate();
  const set = (campo: keyof typeof VACIO, valor: string) => setForm(f => ({ ...f, [campo]: valor }));

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.proveedor_id) return;
    setError("");
    try {
      await crear.mutateAsync({ ...form, importe: toNumber(form.importe), pagado: false });
      onCerrar();
    } catch (err) {
      setError((err instanceof Error && err.message) || "No se pudo crear la deuda");
    }
  };

  const pie = (
    <>
      <Button type="button" variant="outline" className="h-11" onClick={onCerrar}>Cancelar</Button>
      <Button type="submit" form="deuda-form" className="h-11" disabled={!form.proveedor_id || crear.isPending}>Crear deuda</Button>
    </>
  );

  return (
    <ResponsiveDialog open onOpenChange={v => { if (!v) onCerrar(); }} title="Nueva deuda" footer={pie} width="sm">
      <form id="deuda-form" onSubmit={guardar} className="space-y-3 pb-2">
        {proveedores.length === 0 && (
          <p className="rounded-lg bg-warning/10 px-3 py-2 text-xs text-warning">
            No hay proveedores. Crea primero uno en "Tiendas / Proveedores" para poder apuntarle una deuda.
          </p>
        )}
        <FieldRow>
          <Field label="Proveedor *" htmlFor="d-proveedor">
            <Selector id="d-proveedor" required value={form.proveedor_id} onChange={e => set("proveedor_id", e.target.value)}>
              <option value="">Elige proveedor</option>
              {proveedores.map(p => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </Selector>
          </Field>
          <Field label="Importe (€) *" htmlFor="d-importe">
            <Input id="d-importe" type="number" inputMode="decimal" step="0.01" min="0" required className="h-10"
              value={form.importe} onChange={e => set("importe", e.target.value)} />
          </Field>
        </FieldRow>
        <Field label="Concepto" htmlFor="d-concepto">
          <Input id="d-concepto" className="h-10" value={form.concepto} onChange={e => set("concepto", e.target.value)} />
        </Field>
        <Field label="Fecha vencimiento" htmlFor="d-vence">
          <Input id="d-vence" type="date" className="h-10" value={form.fecha_vencimiento} onChange={e => set("fecha_vencimiento", e.target.value)} />
        </Field>
        <Field label="Notas" htmlFor="d-notas">
          <Textarea id="d-notas" rows={2} className="resize-none" value={form.notas} onChange={e => set("notas", e.target.value)} />
        </Field>
        {error && <p className="text-xs text-destructive">{error}</p>}
      </form>
    </ResponsiveDialog>
  );
}
