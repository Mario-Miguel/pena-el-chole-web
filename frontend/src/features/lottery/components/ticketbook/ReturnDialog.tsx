import { useState } from "react";
import { PackageOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, ResponsiveDialog } from "@/shared/ui";
import { TicketBooks } from "../../api";
import type { TicketBook } from "../../types";
import { notifyError } from "@/shared/lib/toasts";

interface ReturnDialogProps {
  abierto: boolean;
  onCambiar: (abierto: boolean) => void;
  talonario: TicketBook;
}

/** Registrar papeletas devueltas sin vender. Montar con `key` para reiniciar. */
export function ReturnDialog({ abierto, onCambiar, talonario }: ReturnDialogProps) {
  const devueltas = talonario.cantidad_devuelta || 0;
  const pendientes = (talonario.cantidad_asignada || 0) - (talonario.cantidad_vendida || 0) - devueltas;
  const [cantidad, setCantidad] = useState(pendientes);
  const actualizar = TicketBooks.useUpdate();

  const confirmar = async () => {
    try {
      await actualizar.mutateAsync({ id: talonario.id, changes: { cantidad_devuelta: devueltas + cantidad, devuelto: true } });
      onCambiar(false);
    } catch (err) {
      notifyError(err);
    }
  };

  return (
    <ResponsiveDialog open={abierto} onOpenChange={onCambiar} width="sm"
      title={<span className="flex items-center gap-2"><PackageOpen className="h-5 w-5 text-warning" /> Registrar devolución</span>}
      description={<><strong>{talonario.integrante_nombre}</strong> — pendientes: <strong className="text-destructive">{pendientes}</strong></>}
      footer={<>
        <Button variant="outline" onClick={() => onCambiar(false)}>Cancelar</Button>
        <Button onClick={confirmar} disabled={cantidad <= 0 || actualizar.isPending} className="bg-warning text-warning-foreground hover:bg-warning/90">
          Confirmar devolución
        </Button>
      </>}>
      <div className="pb-2">
        <Field label="¿Cuántas participaciones se devuelven?" htmlFor="dev-cantidad">
          <Input id="dev-cantidad" type="number" min={0} max={pendientes} value={cantidad}
            onChange={e => setCantidad(Math.min(pendientes, Math.max(0, parseInt(e.target.value) || 0)))} />
        </Field>
      </div>
    </ResponsiveDialog>
  );
}
