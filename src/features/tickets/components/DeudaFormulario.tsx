import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Campo, DialogoAdaptable, FilaCampos } from "@/shared/ui";
import { aNumero } from "@/shared/lib/formato";
import { DeudasProveedor } from "../api";
import type { Proveedor } from "../tipos";
import { SelectNativo } from "./SelectNativo";

// La deuda solo guarda proveedor_id: el proveedor se elige del catálogo
// ("Tiendas / Proveedores") y no se puede escribir a mano.
const VACIO = { proveedor_id: "", concepto: "", importe: "", fecha_vencimiento: "", notas: "" };

interface DeudaFormularioProps {
  proveedores: readonly Proveedor[];
  onCerrar: () => void;
}

export function DeudaFormulario({ proveedores, onCerrar }: DeudaFormularioProps) {
  const [form, setForm] = useState(VACIO);
  const [error, setError] = useState("");
  const crear = DeudasProveedor.useCrear();
  const set = (campo: keyof typeof VACIO, valor: string) => setForm(f => ({ ...f, [campo]: valor }));

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.proveedor_id) return;
    setError("");
    try {
      await crear.mutateAsync({ ...form, importe: aNumero(form.importe), pagado: false });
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
    <DialogoAdaptable abierto onCambiar={v => { if (!v) onCerrar(); }} titulo="Nueva deuda" pie={pie} ancho="sm">
      <form id="deuda-form" onSubmit={guardar} className="space-y-3 pb-2">
        {proveedores.length === 0 && (
          <p className="rounded-lg bg-aviso/10 px-3 py-2 text-xs text-aviso">
            No hay proveedores. Crea primero uno en "Tiendas / Proveedores" para poder apuntarle una deuda.
          </p>
        )}
        <FilaCampos>
          <Campo etiqueta="Proveedor *" htmlFor="d-proveedor">
            <SelectNativo id="d-proveedor" required value={form.proveedor_id} onChange={e => set("proveedor_id", e.target.value)}>
              <option value="">Elige proveedor</option>
              {proveedores.map(p => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </SelectNativo>
          </Campo>
          <Campo etiqueta="Importe (€) *" htmlFor="d-importe">
            <Input id="d-importe" type="number" inputMode="decimal" step="0.01" min="0" required className="h-10"
              value={form.importe} onChange={e => set("importe", e.target.value)} />
          </Campo>
        </FilaCampos>
        <Campo etiqueta="Concepto" htmlFor="d-concepto">
          <Input id="d-concepto" className="h-10" value={form.concepto} onChange={e => set("concepto", e.target.value)} />
        </Campo>
        <Campo etiqueta="Fecha vencimiento" htmlFor="d-vence">
          <Input id="d-vence" type="date" className="h-10" value={form.fecha_vencimiento} onChange={e => set("fecha_vencimiento", e.target.value)} />
        </Campo>
        <Campo etiqueta="Notas" htmlFor="d-notas">
          <Textarea id="d-notas" rows={2} className="resize-none" value={form.notas} onChange={e => set("notas", e.target.value)} />
        </Campo>
        {error && <p className="text-xs text-destructive">{error}</p>}
      </form>
    </DialogoAdaptable>
  );
}
