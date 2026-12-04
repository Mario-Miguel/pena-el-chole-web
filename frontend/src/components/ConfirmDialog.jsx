// Adaptador para el código viejo: misma API de siempre sobre DialogoConfirmar
// (@/shared/ui). El código nuevo usa DialogoConfirmar directamente.
import { DialogoConfirmar } from "@/shared/ui/DialogoConfirmar";

export default function ConfirmDialog({ open, mensaje, onConfirm, onCancel, textoConfirmar = "Eliminar", variante = "destructive" }) {
  return (
    <DialogoConfirmar
      abierto={!!open}
      mensaje={mensaje}
      onConfirmar={onConfirm}
      onCancelar={onCancel}
      textoConfirmar={textoConfirmar}
      variante={variante === "destructive" ? "destructiva" : "normal"}
    />
  );
}
