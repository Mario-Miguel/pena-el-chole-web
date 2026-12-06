import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, ResponsiveDialog, FieldRow } from "@/shared/ui";
import { useUpdateTicketBooks } from "../../api";
import { renumber } from "../../logic";
import type { TicketBook } from "../../types";
import { notifyError } from "@/shared/lib/toasts";

interface NumbersDialogProps {
  abierto: boolean;
  onCambiar: (abierto: boolean) => void;
  talonario: TicketBook;
  /** Talonarios de la misma lotería (los siguientes se renumeran). */
  talLoteria: readonly TicketBook[];
}

/** Cambiar el rango de números; los talonarios siguientes se corren para quedar consecutivos. */
export function NumbersDialog({ abierto, onCambiar, talonario, talLoteria }: NumbersDialogProps) {
  const [inicio, setInicio] = useState(String(talonario.numeros_inicio ?? ""));
  const [fin, setFin] = useState(String(talonario.numeros_fin ?? ""));
  const actualizar = useUpdateTicketBooks();
  const cambios = renumber(talonario, parseInt(inicio), parseInt(fin), talLoteria);

  const guardar = async () => {
    if (!cambios) return;
    try {
      await actualizar.mutateAsync(cambios);
      onCambiar(false);
    } catch (err) {
      notifyError(err);
    }
  };

  return (
    <ResponsiveDialog open={abierto} onOpenChange={onCambiar} width="sm"
      title="Editar números" description={talonario.integrante_nombre}
      footer={<>
        <Button variant="outline" onClick={() => onCambiar(false)}>Cancelar</Button>
        <Button onClick={guardar} disabled={!cambios || actualizar.isPending}>{actualizar.isPending ? "Guardando..." : "Guardar"}</Button>
      </>}>
      <div className="space-y-2 pb-2">
        <FieldRow>
          <Field label="Número inicio" htmlFor="num-inicio">
            <Input id="num-inicio" type="number" value={inicio} onFocus={e => e.target.select()} onChange={e => setInicio(e.target.value)} />
          </Field>
          <Field label="Número fin" htmlFor="num-fin">
            <Input id="num-fin" type="number" value={fin} onFocus={e => e.target.select()} onChange={e => setFin(e.target.value)} />
          </Field>
        </FieldRow>
        {cambios && cambios.length > 1 && (
          <p className="text-xs text-muted-foreground">Se renumerarán también {cambios.length - 1} talonario(s) siguientes para que queden consecutivos.</p>
        )}
      </div>
    </ResponsiveDialog>
  );
}
