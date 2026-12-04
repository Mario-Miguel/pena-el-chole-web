import { useState } from "react";
import { PackageOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Campo, DialogoAdaptable } from "@/shared/ui";
import { Talonarios } from "../../api";
import type { TalonarioLoteria } from "../../tipos";
import { avisarError } from "@/shared/lib/avisos";

interface DialogoDevolucionProps {
  abierto: boolean;
  onCambiar: (abierto: boolean) => void;
  talonario: TalonarioLoteria;
}

/** Registrar papeletas devueltas sin vender. Montar con `key` para reiniciar. */
export function DialogoDevolucion({ abierto, onCambiar, talonario }: DialogoDevolucionProps) {
  const devueltas = talonario.cantidad_devuelta || 0;
  const pendientes = (talonario.cantidad_asignada || 0) - (talonario.cantidad_vendida || 0) - devueltas;
  const [cantidad, setCantidad] = useState(pendientes);
  const actualizar = Talonarios.useActualizar();

  const confirmar = async () => {
    try {
      await actualizar.mutateAsync({ id: talonario.id, cambios: { cantidad_devuelta: devueltas + cantidad, devuelto: true } });
      onCambiar(false);
    } catch (err) {
      avisarError(err);
    }
  };

  return (
    <DialogoAdaptable abierto={abierto} onCambiar={onCambiar} ancho="sm"
      titulo={<span className="flex items-center gap-2"><PackageOpen className="h-5 w-5 text-aviso" /> Registrar devolución</span>}
      descripcion={<><strong>{talonario.integrante_nombre}</strong> — pendientes: <strong className="text-destructive">{pendientes}</strong></>}
      pie={<>
        <Button variant="outline" onClick={() => onCambiar(false)}>Cancelar</Button>
        <Button onClick={confirmar} disabled={cantidad <= 0 || actualizar.isPending} className="bg-aviso text-aviso-foreground hover:bg-aviso/90">
          Confirmar devolución
        </Button>
      </>}>
      <div className="pb-2">
        <Campo etiqueta="¿Cuántas participaciones se devuelven?" htmlFor="dev-cantidad">
          <Input id="dev-cantidad" type="number" min={0} max={pendientes} value={cantidad}
            onChange={e => setCantidad(Math.min(pendientes, Math.max(0, parseInt(e.target.value) || 0)))} />
        </Campo>
      </div>
    </DialogoAdaptable>
  );
}
