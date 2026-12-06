import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field, ResponsiveDialog, FieldRow } from "@/shared/ui";
import { toNumber } from "@/shared/lib/format";
import { Fees } from "@/features/finance/api";
import { Members } from "../api";
import type { MemberCategory } from "../types";
import { CATEGORIES, ROLE_LABELS, ROLE_ORDER } from "../logic";
import { notifyFailure } from "@/shared/lib/toasts";

const SIN_CARGO = "__sin_cargo__";

interface Formulario {
  nombre: string;
  categoria: MemberCategory;
  cargo: string;
  concepto: string;
  importe: string;
}

const formularioInicial = (): Formulario => ({
  nombre: "", categoria: "socios", cargo: "",
  concepto: `Cuota anual ${new Date().getFullYear()}`, importe: "50",
});

type Errores = Partial<Record<"nombre" | "categoria" | "importe", string>>;

function validar(f: Formulario): Errores {
  const e: Errores = {};
  if (!f.nombre.trim()) e.nombre = "El nombre es obligatorio";
  if (!f.categoria) e.categoria = "Selecciona una categoría";
  if (f.concepto.trim() && toNumber(f.importe) <= 0) e.importe = "El importe debe ser mayor que 0";
  return e;
}

interface NewPartnerDialogProps {
  abierto: boolean;
  onCerrar: () => void;
}

/** Alta de un miembro con, opcionalmente, su primera cuota (pendiente). */
export function NewPartnerDialog({ abierto, onCerrar }: NewPartnerDialogProps) {
  const [form, setForm] = useState<Formulario>(formularioInicial);
  const [errores, setErrores] = useState<Errores>({});
  const crearIntegrante = Members.useCreate();
  const crearCuota = Fees.useCreate();
  const guardando = crearIntegrante.isPending || crearCuota.isPending;

  const cambiar = <K extends keyof Formulario>(campo: K, valor: Formulario[K]) => setForm(f => ({ ...f, [campo]: valor }));

  const cerrar = () => {
    setForm(formularioInicial());
    setErrores({});
    onCerrar();
  };

  const guardar = async () => {
    const e = validar(form);
    setErrores(e);
    if (Object.keys(e).length) return;
    try {
      const integrante = await crearIntegrante.mutateAsync({
        nombre: form.nombre.trim(),
        categoria: form.categoria,
        ...(form.categoria === "cargos" && form.cargo ? { cargo: form.cargo } : {}),
      });
      if (form.concepto.trim()) {
        await crearCuota.mutateAsync({
          integrante_id: integrante.id,
          integrante_nombre: integrante.nombre,
          concepto: form.concepto.trim(),
          importe: toNumber(form.importe),
          pagada: false,
        });
      }
      cerrar();
    } catch (err) {
      notifyFailure(err, "No se pudo guardar el miembro");
    }
  };

  return (
    <ResponsiveDialog
      open={abierto}
      onOpenChange={a => { if (!a) cerrar(); }}
      title="Nuevo miembro"
      footer={<>
        <Button variant="outline" onClick={cerrar}>Cancelar</Button>
        <Button onClick={() => void guardar()} disabled={guardando}>{guardando ? "Guardando…" : "Guardar"}</Button>
      </>}
    >
      <div className="space-y-3">
        <Field label="Nombre completo *" htmlFor="socio-nombre" error={errores.nombre}>
          <Input id="socio-nombre" value={form.nombre} onChange={e => cambiar("nombre", e.target.value)}
            aria-invalid={!!errores.nombre} />
        </Field>
        <FieldRow>
          <Field label="Categoría" error={errores.categoria}>
            <Select value={form.categoria} onValueChange={v => setForm(f => ({ ...f, categoria: v, cargo: "" }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {CATEGORIES.map(c => <SelectItem key={c.clave} value={c.clave}>{c.etiqueta}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          {form.categoria === "cargos" && (
            <Field label="Cargo">
              <Select value={form.cargo || SIN_CARGO} onValueChange={v => cambiar("cargo", v === SIN_CARGO ? "" : v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={SIN_CARGO}>Sin cargo</SelectItem>
                  {ROLE_ORDER.map(c => <SelectItem key={c} value={c}>{ROLE_LABELS[c]}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
          )}
        </FieldRow>
        <FieldRow>
          <Field label="Concepto de la cuota" htmlFor="socio-concepto" help="Vacío: no se crea cuota.">
            <Input id="socio-concepto" value={form.concepto} onChange={e => cambiar("concepto", e.target.value)} />
          </Field>
          <Field label="Importe (€)" htmlFor="socio-importe" error={errores.importe}>
            <Input id="socio-importe" type="number" inputMode="decimal" min={0} step="0.01" value={form.importe}
              onChange={e => cambiar("importe", e.target.value)} aria-invalid={!!errores.importe} />
          </Field>
        </FieldRow>
      </div>
    </ResponsiveDialog>
  );
}
