import { useEffect, useState } from "react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Campo, DialogoAdaptable, FilaCampos } from "@/shared/ui";
import type { LoteCerveza } from "../tipos";

export interface DatosLote {
  tipo: string;
  cantidad: string;
  coste: string;
  fecha: string;
  notas: string;
  consumido_ajuste: string;
}

interface FormLoteProps {
  abierto: boolean;
  onCambiar: (abierto: boolean) => void;
  /** null = lote nuevo. */
  lote: LoteCerveza | null;
  tiposExistentes: readonly string[];
  guardando: boolean;
  onGuardar: (datos: DatosLote) => void;
}

function inicial(lote: LoteCerveza | null): DatosLote {
  if (!lote) return { tipo: "", cantidad: "", coste: "", fecha: format(new Date(), "yyyy-MM-dd"), notas: "", consumido_ajuste: "0" };
  return {
    tipo: lote.tipo || "",
    cantidad: String(lote.cantidad ?? ""),
    coste: String(lote.coste || 0),
    fecha: lote.fecha,
    notas: lote.notas || "",
    consumido_ajuste: String(lote.consumido_ajuste || 0),
  };
}

/** Alta o edición de un lote del inventario. */
export function FormLote({ abierto, onCambiar, lote, tiposExistentes, guardando, onGuardar }: FormLoteProps) {
  const [datos, setDatos] = useState<DatosLote>(() => inicial(lote));
  useEffect(() => { if (abierto) setDatos(inicial(lote)); }, [abierto, lote]);

  const cambiar = (campo: keyof DatosLote) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setDatos(d => ({ ...d, [campo]: e.target.value }));
  const nuevo = !lote;
  const valido = nuevo ? !!datos.tipo.trim() && !!datos.cantidad && !!datos.fecha : true;

  return (
    <DialogoAdaptable
      abierto={abierto}
      onCambiar={onCambiar}
      titulo={nuevo ? "Nuevo lote de cerveza" : "Editar lote"}
      pie={<>
        <Button variant="outline" onClick={() => onCambiar(false)}>Cancelar</Button>
        <Button disabled={!valido || guardando} onClick={() => onGuardar(datos)}>{nuevo ? "Añadir" : "Guardar cambios"}</Button>
      </>}
    >
      <div className="space-y-3 pb-2">
        <Campo etiqueta={nuevo ? "Tipo de cerveza *" : "Nombre / tipo"} htmlFor="lote-tipo">
          <Input id="lote-tipo" list="tipos-sugeridos" placeholder="Ej: Estrella, Voll-Damm..." value={datos.tipo} onChange={cambiar("tipo")} />
          <datalist id="tipos-sugeridos">{tiposExistentes.map(t => <option key={t} value={t} />)}</datalist>
        </Campo>
        <FilaCampos>
          <Campo etiqueta={nuevo ? "Cantidad (uds) *" : "Cantidad total (uds)"} htmlFor="lote-cantidad">
            <Input id="lote-cantidad" type="number" inputMode="numeric" min={nuevo ? 1 : 0} placeholder="Ej: 24" value={datos.cantidad} onChange={cambiar("cantidad")} />
          </Campo>
          <Campo etiqueta="Coste total (€)" htmlFor="lote-coste">
            <Input id="lote-coste" type="number" inputMode="decimal" min={0} step="0.01" placeholder="Ej: 18.50" value={datos.coste} onChange={cambiar("coste")} />
          </Campo>
        </FilaCampos>
        {nuevo ? (
          <Campo etiqueta="Fecha *" htmlFor="lote-fecha">
            <Input id="lote-fecha" type="date" value={datos.fecha} onChange={cambiar("fecha")} />
          </Campo>
        ) : (
          <Campo etiqueta="Consumidas (ajuste manual)" htmlFor="lote-ajuste"
            ayuda="El consumo automático se calcula aparte. Usa el ajuste para correcciones manuales.">
            <Input id="lote-ajuste" type="number" inputMode="numeric" min={0} value={datos.consumido_ajuste} onChange={cambiar("consumido_ajuste")} />
          </Campo>
        )}
        <Campo etiqueta="Notas (opcional)" htmlFor="lote-notas">
          <Input id="lote-notas" placeholder="Notas opcionales..." value={datos.notas} onChange={cambiar("notas")} />
        </Campo>
      </div>
    </DialogoAdaptable>
  );
}
