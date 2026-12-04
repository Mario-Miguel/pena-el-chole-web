import type { ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface DialogoConfirmarProps {
  abierto: boolean;
  mensaje: ReactNode;
  onConfirmar: () => void;
  /** Al pulsar Cancelar o cerrar el diálogo. */
  onCancelar: () => void;
  textoConfirmar?: string;
  /** "destructiva" (borrar, por defecto) o "normal" (acciones con el color de marca). */
  variante?: "destructiva" | "normal";
}

/** Pide confirmación antes de una acción. Sustituye a `window.confirm`. */
export function DialogoConfirmar({
  abierto, mensaje, onConfirmar, onCancelar, textoConfirmar = "Eliminar", variante = "destructiva",
}: DialogoConfirmarProps) {
  const destructiva = variante === "destructiva";
  return (
    <Dialog open={abierto} onOpenChange={v => { if (!v) onCancelar(); }}>
      <DialogContent className="max-w-sm rounded-2xl">
        <div className="flex flex-col items-center gap-4 py-2">
          <div className={cn("flex h-12 w-12 items-center justify-center rounded-full", destructiva ? "bg-destructive/10" : "bg-primary/10")}>
            <AlertTriangle className={cn("h-6 w-6", destructiva ? "text-destructive" : "text-marca")} />
          </div>
          <DialogTitle className="text-center text-sm font-medium leading-relaxed text-foreground">
            {mensaje || "¿Confirmar acción?"}
          </DialogTitle>
          <DialogDescription className="sr-only">Confirma o cancela la acción.</DialogDescription>
          <div className="flex w-full gap-3">
            <Button variant="outline" onClick={onCancelar} className="h-10 flex-1 rounded-xl">Cancelar</Button>
            <Button variant={destructiva ? "destructive" : "default"} onClick={onConfirmar} className="h-10 flex-1 rounded-xl">
              {textoConfirmar}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
