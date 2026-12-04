import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Campo, FilaCampos, Segmentado } from "@/shared/ui";
import { cn } from "@/lib/utils";
import type { AsignacionManual } from "./useAsignacionManual";
import type { Integrante } from "@/features/integrantes/tipos";

interface FormManualProps {
  m: AsignacionManual;
  loteriaId: string;
  elegibles: readonly Integrante[];
  nombresExternos: string[];
  yaAsignadas: number;
  limite: number;
}

const TITULAR = [{ valor: "socio", etiqueta: "Socio" }, { valor: "externo", etiqueta: "Externo" }] as const;

export function FormManual({ m, loteriaId, elegibles, nombresExternos, yaAsignadas, limite }: FormManualProps) {
  const { form, set, cantidad } = m;
  const sobreasignado = limite > 0 && yaAsignadas + cantidad > limite;
  const idLista = `externos-${loteriaId}`;

  return (
    <div className="space-y-3">
      <Segmentado opciones={TITULAR} valor={form.externo ? "externo" : "socio"} onCambiar={v => set("externo", v === "externo")} />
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
      <FilaCampos>
        <Campo etiqueta="Número inicio" htmlFor="man-inicio">
          <Input id="man-inicio" type="number" value={form.numeros_inicio} placeholder="001" onChange={e => set("numeros_inicio", e.target.value)} />
        </Campo>
        <Campo etiqueta="Número fin" htmlFor="man-fin">
          <Input id="man-fin" type="number" value={form.numeros_fin} placeholder="020" onChange={e => set("numeros_fin", e.target.value)} />
        </Campo>
      </FilaCampos>
      {cantidad > 0 && (
        <p className={cn("text-xs font-semibold", sobreasignado ? "text-destructive" : "text-marca")}>
          {sobreasignado && "⚠ "}{cantidad} participaciones
          {sobreasignado && ` — supera el límite (disponibles: ${Math.max(0, limite - yaAsignadas)})`}
        </p>
      )}
    </div>
  );
}

export const puedeGuardarManual = (m: AsignacionManual, yaAsignadas: number, limite: number) =>
  !m.guardando && m.titularOk && !!m.form.numeros_inicio && !!m.form.numeros_fin && m.cantidad > 0
  && !(limite > 0 && yaAsignadas + m.cantidad > limite);
