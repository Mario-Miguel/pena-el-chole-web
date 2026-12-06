import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/shared/ui";
import { euros } from "@/shared/lib/format";
import { notify, TicketBooks } from "../../api";
import { isCompleted } from "../../logic";
import type { Lottery, TicketBook } from "../../types";
import { SoldPicker } from "./SoldPicker";
import { notifyError } from "@/shared/lib/toasts";

interface SoldDialogProps {
  abierto: boolean;
  onCambiar: (abierto: boolean) => void;
  talonario: TicketBook;
  loteria: Lottery;
  precio: number;
}

/** Gestión: corregir las papeletas vendidas de un talonario. Montar con `key` para reiniciar. */
export function SoldDialog({ abierto, onCambiar, talonario, loteria, precio }: SoldDialogProps) {
  const asignadas = talonario.cantidad_asignada || 0;
  const [vendidas, setVendidas] = useState(talonario.cantidad_vendida || 0);
  const actualizar = TicketBooks.useUpdate();

  const guardar = async () => {
    const valor = Math.min(asignadas, Math.max(0, vendidas));
    try {
      await actualizar.mutateAsync({ id: talonario.id, changes: { cantidad_vendida: valor } });
      if (isCompleted(talonario, valor)) {
        notify(
          `🎫 ${talonario.integrante_nombre} ha vendido todos sus números`,
          `${talonario.integrante_nombre} ha vendido las ${asignadas} participaciones del talonario Nº ${talonario.numeros_inicio}–${talonario.numeros_fin} de la lotería "${loteria.nombre || ""}".`,
        );
      }
      onCambiar(false);
    } catch (err) {
      notifyError(err);
    }
  };

  return (
    <ResponsiveDialog open={abierto} onOpenChange={onCambiar} width="sm"
      title="Papeletas vendidas"
      description={`${talonario.integrante_nombre} · Nº ${talonario.numeros_inicio}–${talonario.numeros_fin} · ${asignadas} asignadas`}
      footer={<>
        <Button variant="outline" onClick={() => onCambiar(false)}>Cancelar</Button>
        <Button onClick={guardar} disabled={actualizar.isPending}>{actualizar.isPending ? "Guardando..." : "Guardar"}</Button>
      </>}>
      <div className="space-y-2 pb-2">
        <SoldPicker valor={vendidas} onCambiar={setVendidas} max={asignadas} />
        <p className="text-center text-xs text-muted-foreground">{euros(vendidas * precio)} recaudado</p>
      </div>
    </ResponsiveDialog>
  );
}
