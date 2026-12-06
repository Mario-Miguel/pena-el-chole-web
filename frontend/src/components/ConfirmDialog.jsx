// Adaptador para el código viejo: misma API de siempre sobre ConfirmDialog
// (@/shared/ui). El código nuevo usa ese directamente.
import { ConfirmDialog as SharedConfirmDialog } from "@/shared/ui/ConfirmDialog";

export default function ConfirmDialog({ open, mensaje, onConfirm, onCancel, textoConfirmar = "Eliminar", variante = "destructive" }) {
  return (
    <SharedConfirmDialog
      open={!!open}
      message={mensaje}
      onConfirm={onConfirm}
      onCancel={onCancel}
      confirmText={textoConfirmar}
      variant={variante === "destructive" ? "destructive" : "default"}
    />
  );
}
