import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field, FieldRow, SegmentedControl } from "@/shared/ui";
import { cn } from "@/lib/utils";
import type { ManualAssignment } from "./useManualAssignment";
import type { Member } from "@/features/members/types";

interface ManualFormProps {
  m: ManualAssignment;
  loteriaId: string;
  elegibles: readonly Member[];
  nombresExternos: string[];
  yaAsignadas: number;
  limite: number;
}

const TITULAR = [{ value: "socio", label: "Socio" }, { value: "externo", label: "Externo" }] as const;

export function ManualForm({ m, loteriaId, elegibles, nombresExternos, yaAsignadas, limite }: ManualFormProps) {
  const { form, set, cantidad } = m;
  const sobreasignado = limite > 0 && yaAsignadas + cantidad > limite;
  const idLista = `externos-${loteriaId}`;

  return (
    <div className="space-y-3">
      <SegmentedControl options={TITULAR} value={form.externo ? "externo" : "socio"} onChange={v => set("externo", v === "externo")} />
      {form.externo ? (
        <div className="space-y-2">
          <Input value={form.nombre_externo} list={idLista} placeholder="Nombre (comercio, persona...)" aria-label="Nombre del externo"
            onChange={e => set("nombre_externo", e.target.value)} />
          <datalist id={idLista}>{nombresExternos.map(n => <option key={n} value={n} />)}</datalist>
          <Input value={form.contacto} placeholder="Contacto: teléfono, dirección... (opcional)" aria-label="Contacto"
            onChange={e => set("contacto", e.target.value)} />
        </div>
      ) : (
        <Select value={form.integrante_id} onValueChange={v => set("integrante_id", v)}>
          <SelectTrigger aria-label="Socio"><SelectValue placeholder="Seleccionar socio..." /></SelectTrigger>
          <SelectContent>
            {elegibles.map(i => <SelectItem key={i.id} value={i.id}>{i.nombre}</SelectItem>)}
          </SelectContent>
        </Select>
      )}
      <FieldRow>
        <Field label="Número inicio" htmlFor="man-inicio">
          <Input id="man-inicio" type="number" value={form.numeros_inicio} placeholder="001" onChange={e => set("numeros_inicio", e.target.value)} />
        </Field>
        <Field label="Número fin" htmlFor="man-fin">
          <Input id="man-fin" type="number" value={form.numeros_fin} placeholder="020" onChange={e => set("numeros_fin", e.target.value)} />
        </Field>
      </FieldRow>
      {cantidad > 0 && (
        <p className={cn("text-xs font-semibold", sobreasignado ? "text-destructive" : "text-brand")}>
          {sobreasignado && "⚠ "}{cantidad} participaciones
          {sobreasignado && ` — supera el límite (disponibles: ${Math.max(0, limite - yaAsignadas)})`}
        </p>
      )}
    </div>
  );
}

export const canSaveManual = (m: ManualAssignment, yaAsignadas: number, limite: number) =>
  !m.guardando && m.titularOk && !!m.form.numeros_inicio && !!m.form.numeros_fin && m.cantidad > 0
  && !(limite > 0 && yaAsignadas + m.cantidad > limite);
