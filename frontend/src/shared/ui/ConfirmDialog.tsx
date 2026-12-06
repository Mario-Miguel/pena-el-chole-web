import type { ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ConfirmDialogProps {
  open: boolean;
  message: ReactNode;
  onConfirm: () => void;
  /** Al pulsar Cancelar o cerrar el diálogo. */
  onCancel: () => void;
  confirmText?: string;
  /** "destructive" (borrar, por defecto) o "default" (acciones con el color de marca). */
  variant?: "destructive" | "default";
}

/** Pide confirmación antes de una acción. Sustituye a `window.confirm`. */
export function ConfirmDialog({
  open, message, onConfirm, onCancel, confirmText = "Eliminar", variant = "destructive",
}: ConfirmDialogProps) {
  const destructiva = variant === "destructive";
  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onCancel(); }}>
      <DialogContent className="max-w-sm rounded-2xl">
        <div className="flex flex-col items-center gap-4 py-2">
          <div className={cn("icon-box h-12 w-12 rounded-full", destructiva ? "tone-danger" : "tone-brand")}>
            <AlertTriangle className="h-6 w-6" />
          </div>
          <DialogTitle className="text-center text-sm font-medium leading-relaxed text-foreground">
            {message || "¿Confirmar acción?"}
          </DialogTitle>
          <DialogDescription className="sr-only">Confirma o cancela la acción.</DialogDescription>
          <div className="flex w-full gap-3">
            <Button variant="outline" onClick={onCancel} className="flex-1">Cancelar</Button>
            <Button variant={destructiva ? "destructive" : "default"} onClick={onConfirm} className="flex-1">
              {confirmText}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
