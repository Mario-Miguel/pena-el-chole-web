import { useState, type ChangeEvent } from "react";
import { Save } from "lucide-react";
import { api } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Campo, DialogoAdaptable, FilaCampos } from "@/shared/ui";
import { euros } from "@/shared/lib/formato";
import { cn } from "@/lib/utils";
import { Loterias } from "../api";
import type { DatosLoteria, Loteria } from "../tipos";
import { avisarError } from "@/shared/lib/avisos";

function datosIniciales(l: Loteria | null): DatosLoteria {
  return {
    nombre: l?.nombre ?? "",
    descripcion: l?.descripcion ?? "",
    estado: l?.estado ?? "activa",
    fecha_limite: l?.fecha_limite ? l.fecha_limite.substring(0, 10) : "",
    numero_que_se_juega: l?.numero_que_se_juega ?? "",
    precio_carroza: l?.precio_carroza ?? 0,
    precio_participacion: l?.precio_participacion ?? 1,
    total_papeletas: l?.total_papeletas ?? 0,
    imagen_papeleta_url: l?.imagen_papeleta_url ?? "",
  };
}

interface FormularioLoteriaProps {
  abierto: boolean;
  onCambiar: (abierto: boolean) => void;
  /** null para crear una campaña nueva. */
  loteria: Loteria | null;
}

/** Crear o editar una campaña de lotería. Montar con `key` para reiniciar el formulario. */
export function FormularioLoteria({ abierto, onCambiar, loteria }: FormularioLoteriaProps) {
  const [form, setForm] = useState<DatosLoteria>(() => datosIniciales(loteria));
  const [subiendo, setSubiendo] = useState(false);
  const crear = Loterias.useCrear();
  const actualizar = Loterias.useActualizar();
  const guardando = crear.isPending || actualizar.isPending;

  const set = <K extends keyof DatosLoteria>(k: K, v: DatosLoteria[K]) => setForm(p => ({ ...p, [k]: v }));
  const beneficio = (form.precio_participacion || 0) - (form.precio_carroza || 0);
  const seleccionar = (e: { target: HTMLInputElement }) => e.target.select();

  const subirImagen = async (e: ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    setSubiendo(true);
    try {
      const { file_url } = await api.uploadFile({ file: archivo });
      set("imagen_papeleta_url", file_url);
    } catch (err) {
      avisarError(err, "No se pudo subir la imagen");
    } finally {
      setSubiendo(false);
    }
  };

  const guardar = async () => {
    try {
      if (loteria) await actualizar.mutateAsync({ id: loteria.id, cambios: form });
      else await crear.mutateAsync(form);
      onCambiar(false);
    } catch (err) {
      avisarError(err);
    }
  };

  return (
    <DialogoAdaptable abierto={abierto} onCambiar={onCambiar} ancho="lg"
      titulo={loteria ? "Editar lotería" : "Nueva campaña de lotería"}
      pie={<>
        <Button variant="outline" onClick={() => onCambiar(false)}>Cancelar</Button>
        <Button onClick={guardar} disabled={!form.nombre || guardando || subiendo}>
          <Save /> {guardando ? "Guardando..." : "Guardar"}
        </Button>
      </>}>
      <div className="space-y-3 pb-2">
        <Campo etiqueta="Nombre" htmlFor="lot-nombre">
          <Input id="lot-nombre" value={form.nombre} onChange={e => set("nombre", e.target.value)} placeholder="Ej: Lotería Navidad 2026" />
        </Campo>
        <FilaCampos>
          <Campo etiqueta="Número que se juega" htmlFor="lot-numero">
            <Input id="lot-numero" value={form.numero_que_se_juega} inputMode="numeric"
              onChange={e => set("numero_que_se_juega", e.target.value)} placeholder="Ej: 12345" />
          </Campo>
          <Campo etiqueta="Fecha límite de entrega" htmlFor="lot-fecha">
            <Input id="lot-fecha" type="date" value={form.fecha_limite} onChange={e => set("fecha_limite", e.target.value)} />
          </Campo>
        </FilaCampos>
        <Campo etiqueta="Total papeletas adquiridas (límite máximo asignable)" htmlFor="lot-total"
          ayuda="Introduce el total de papeletas que la peña ha adquirido para esta campaña. Se usará para controlar la asignación.">
          <Input id="lot-total" type="number" min={0} step={1} value={form.total_papeletas || ""} onFocus={seleccionar}
            onChange={e => set("total_papeletas", parseInt(e.target.value) || 0)} placeholder="Ej: 500" />
        </Campo>
        <FilaCampos>
          <Campo etiqueta="Precio por papeleta (€ total)" htmlFor="lot-precio">
            <Input id="lot-precio" type="number" min={0} step={0.5} value={form.precio_participacion} onFocus={seleccionar}
              onChange={e => set("precio_participacion", parseFloat(e.target.value) || 0)} />
          </Campo>
          <Campo etiqueta="Parte que se juega (€ para premio)" htmlFor="lot-carroza">
            <Input id="lot-carroza" type="number" min={0} step={0.5} value={form.precio_carroza} onFocus={seleccionar}
              onChange={e => set("precio_carroza", parseFloat(e.target.value) || 0)} />
          </Campo>
        </FilaCampos>
        {(form.precio_participacion > 0 || form.precio_carroza > 0) && (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-primary/5 px-4 py-2.5">
            <span className="text-xs text-muted-foreground">Beneficio neto para la peña:</span>
            <span className="text-sm font-black text-marca">{euros(beneficio)} / papeleta</span>
          </div>
        )}
        <Campo etiqueta="Imagen de la papeleta (opcional)">
          {form.imagen_papeleta_url ? (
            <div className="flex items-center gap-3">
              <img src={form.imagen_papeleta_url} alt="Papeleta" className="h-16 rounded-lg border border-border object-contain" />
              <Button variant="ghost" size="sm" className="text-destructive" onClick={() => set("imagen_papeleta_url", "")}>Eliminar</Button>
            </div>
          ) : (
            <label className={cn(
              "flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border-2 border-dashed border-border px-4 py-3 transition-colors hover:border-primary/40",
              subiendo && "pointer-events-none opacity-60",
            )}>
              <input type="file" accept="image/*" className="hidden" onChange={subirImagen} />
              <span className="text-xs text-muted-foreground">{subiendo ? "Subiendo..." : "Toca para subir la imagen de la papeleta"}</span>
            </label>
          )}
        </Campo>
        <Campo etiqueta="Descripción / notas (opcional)" htmlFor="lot-desc">
          <Textarea id="lot-desc" value={form.descripcion} rows={2} className="resize-none"
            onChange={e => set("descripcion", e.target.value)} placeholder="Descripción de la campaña..." />
        </Campo>
      </div>
    </DialogoAdaptable>
  );
}
