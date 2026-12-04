import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DialogoAdaptable } from "@/shared/ui";
import { euros } from "@/shared/lib/formato";
import { notificar, Talonarios } from "../../api";
import { seCompleta } from "../../logica";
import type { Loteria, TalonarioLoteria } from "../../tipos";
import { SelectorVendidas } from "./SelectorVendidas";
import { avisarError } from "@/shared/lib/avisos";

interface DialogoVendidasProps {
  abierto: boolean;
  onCambiar: (abierto: boolean) => void;
  talonario: TalonarioLoteria;
  loteria: Loteria;
  precio: number;
}

/** Gestión: corregir las papeletas vendidas de un talonario. Montar con `key` para reiniciar. */
export function DialogoVendidas({ abierto, onCambiar, talonario, loteria, precio }: DialogoVendidasProps) {
  const asignadas = talonario.cantidad_asignada || 0;
  const [vendidas, setVendidas] = useState(talonario.cantidad_vendida || 0);
  const actualizar = Talonarios.useActualizar();

  const guardar = async () => {
    const valor = Math.min(asignadas, Math.max(0, vendidas));
    try {
      await actualizar.mutateAsync({ id: talonario.id, cambios: { cantidad_vendida: valor } });
      if (seCompleta(talonario, valor)) {
        notificar(
          `🎫 ${talonario.integrante_nombre} ha vendido todos sus números`,
          `${talonario.integrante_nombre} ha vendido las ${asignadas} participaciones del talonario Nº ${talonario.numeros_inicio}–${talonario.numeros_fin} de la lotería "${loteria.nombre || ""}".`,
        );
      }
      onCambiar(false);
    } catch (err) {
      avisarError(err);
    }
  };

  return (
    <DialogoAdaptable abierto={abierto} onCambiar={onCambiar} ancho="sm"
      titulo="Papeletas vendidas"
      descripcion={`${talonario.integrante_nombre} · Nº ${talonario.numeros_inicio}–${talonario.numeros_fin} · ${asignadas} asignadas`}
      pie={<>
        <Button variant="outline" onClick={() => onCambiar(false)}>Cancelar</Button>
        <Button onClick={guardar} disabled={actualizar.isPending}>{actualizar.isPending ? "Guardando..." : "Guardar"}</Button>
      </>}>
      <div className="space-y-2 pb-2">
        <SelectorVendidas valor={vendidas} onCambiar={setVendidas} max={asignadas} />
        <p className="text-center text-xs text-muted-foreground">{euros(vendidas * precio)} recaudado</p>
      </div>
    </DialogoAdaptable>
  );
}
