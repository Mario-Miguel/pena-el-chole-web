import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Campo, DialogoAdaptable, FilaCampos } from "@/shared/ui";
import { useActualizarTalonarios } from "../../api";
import { renumerar } from "../../logica";
import type { TalonarioLoteria } from "../../tipos";
import { avisarError } from "@/shared/lib/avisos";

interface DialogoNumerosProps {
  abierto: boolean;
  onCambiar: (abierto: boolean) => void;
  talonario: TalonarioLoteria;
  /** Talonarios de la misma lotería (los siguientes se renumeran). */
  talLoteria: readonly TalonarioLoteria[];
}

/** Cambiar el rango de números; los talonarios siguientes se corren para quedar consecutivos. */
export function DialogoNumeros({ abierto, onCambiar, talonario, talLoteria }: DialogoNumerosProps) {
  const [inicio, setInicio] = useState(String(talonario.numeros_inicio ?? ""));
  const [fin, setFin] = useState(String(talonario.numeros_fin ?? ""));
  const actualizar = useActualizarTalonarios();
  const cambios = renumerar(talonario, parseInt(inicio), parseInt(fin), talLoteria);

  const guardar = async () => {
    if (!cambios) return;
    try {
      await actualizar.mutateAsync(cambios);
      onCambiar(false);
    } catch (err) {
      avisarError(err);
    }
  };

  return (
    <DialogoAdaptable abierto={abierto} onCambiar={onCambiar} ancho="sm"
      titulo="Editar números" descripcion={talonario.integrante_nombre}
      pie={<>
        <Button variant="outline" onClick={() => onCambiar(false)}>Cancelar</Button>
        <Button onClick={guardar} disabled={!cambios || actualizar.isPending}>{actualizar.isPending ? "Guardando..." : "Guardar"}</Button>
      </>}>
      <div className="space-y-2 pb-2">
        <FilaCampos>
          <Campo etiqueta="Número inicio" htmlFor="num-inicio">
            <Input id="num-inicio" type="number" value={inicio} onFocus={e => e.target.select()} onChange={e => setInicio(e.target.value)} />
          </Campo>
          <Campo etiqueta="Número fin" htmlFor="num-fin">
            <Input id="num-fin" type="number" value={fin} onFocus={e => e.target.select()} onChange={e => setFin(e.target.value)} />
          </Campo>
        </FilaCampos>
        {cambios && cambios.length > 1 && (
          <p className="text-xs text-muted-foreground">Se renumerarán también {cambios.length - 1} talonario(s) siguientes para que queden consecutivos.</p>
        )}
      </div>
    </DialogoAdaptable>
  );
}
