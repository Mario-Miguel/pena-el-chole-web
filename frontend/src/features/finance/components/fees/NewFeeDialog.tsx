import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Field, ResponsiveDialog } from "@/shared/ui";
import { cn } from "@/lib/utils";
import { Fees } from "../../api";
import { Notifications, type Member } from "../../sources";
import { PRESET_AMOUNTS } from "../../logic";
import { notifyError } from "@/shared/lib/toasts";

interface NewFeeDialogProps {
  abierto: boolean;
  onCambiar: (abierto: boolean) => void;
  /** Socios y cargos, ya ordenados. */
  integrantes: Member[];
  /** Cuota mensual configurada: importe propuesto. */
  importeInicial: number;
}

/** Crea la misma cuota (pendiente) para varios integrantes y, si se pide, avisa a la peña. */
export function NewFeeDialog({ abierto, onCambiar, integrantes, importeInicial }: NewFeeDialogProps) {
  const [concepto, setConcepto] = useState("");
  const [importe, setImporte] = useState(importeInicial);
  const [seleccion, setSeleccion] = useState<string[]>([]);
  const [todos, setTodos] = useState(false);
  const [avisar, setAvisar] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const crearCuota = Fees.useCreate();
  const crearNotificacion = Notifications.useCreate();

  const cuantos = todos ? integrantes.length : seleccion.length;
  const valido = !!concepto.trim() && (seleccion.length > 0 || todos) && importe > 0;

  const crear = async () => {
    if (!valido) return;
    setGuardando(true);
    try {
      const elegidos = todos ? integrantes : integrantes.filter(i => seleccion.includes(i.id));
      await Promise.all(elegidos.map(i => crearCuota.mutateAsync({
        integrante_id: i.id, integrante_nombre: i.nombre, concepto: concepto.trim(), importe, pagada: false,
      })));
      if (avisar) {
        await crearNotificacion.mutateAsync({
          titulo: `💰 Cuota pendiente: ${concepto.trim()}`,
          mensaje: `Importe a pagar: ${importe.toFixed(2)}€. Afecta a ${elegidos.length} socio${elegidos.length !== 1 ? "s" : ""}: ${elegidos.map(i => i.nombre).join(", ")}.`,
          tipo: "otro",
          archivada: false,
        });
      }
      onCambiar(false);
    } catch (e) {
      notifyError(e, "No se han podido crear las cuotas");
    } finally {
      setGuardando(false);
    }
  };

  const alternarTodos = () => {
    setSeleccion(!todos ? integrantes.map(i => i.id) : []);
    setTodos(v => !v);
  };

  return (
    <ResponsiveDialog open={abierto} onOpenChange={onCambiar} title="Nueva cuota" width="sm"
      footer={
        <Button onClick={crear} disabled={!valido || guardando}>
          {guardando ? "Creando..." : `Crear cuota (${cuantos} persona${cuantos !== 1 ? "s" : ""})`}
        </Button>
      }>
      <div className="space-y-4">
        <Field label="Concepto" htmlFor="cuota-concepto">
          <Input id="cuota-concepto" autoFocus value={concepto} onChange={e => setConcepto(e.target.value)} placeholder="Ej: Cuota anual 2025" />
        </Field>

        <Field label="Importe" htmlFor="cuota-importe">
          <div className="mb-2 flex flex-wrap gap-2">
            {PRESET_AMOUNTS.map(v => (
              <button key={v} type="button" onClick={() => setImporte(v)}
                className={cn("h-8 rounded-lg border px-3 text-sm font-bold transition-colors",
                  importe === v ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:border-primary/40")}>
                {v}€
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Input id="cuota-importe" type="number" inputMode="decimal" value={importe || ""} placeholder="Otro importe"
              onChange={e => setImporte(parseFloat(e.target.value) || 0)} />
            <span className="font-bold text-muted-foreground">€</span>
          </div>
        </Field>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Integrantes</span>
            <Button type="button" variant="link" size="sm" className="h-8 px-0" onClick={alternarTodos}>
              {todos ? "Deseleccionar todos" : "Seleccionar todos"}
            </Button>
          </div>
          <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-border p-2">
            {integrantes.map(i => (
              <label key={i.id} className="flex min-h-8 cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-muted">
                <Checkbox checked={todos || seleccion.includes(i.id)}
                  onCheckedChange={v => {
                    setTodos(false);
                    setSeleccion(prev => (v === true ? [...prev, i.id] : prev.filter(id => id !== i.id)));
                  }} />
                <span className="text-sm text-foreground">{i.nombre}</span>
              </label>
            ))}
          </div>
        </div>

        <label className="flex min-h-8 cursor-pointer select-none items-center gap-2">
          <Checkbox checked={avisar} onCheckedChange={v => setAvisar(v === true)} />
          <span className="text-sm text-muted-foreground">Enviar notificación de aviso a la peña</span>
        </label>
      </div>
    </ResponsiveDialog>
  );
}
