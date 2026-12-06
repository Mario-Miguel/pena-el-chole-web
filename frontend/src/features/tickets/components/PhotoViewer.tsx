import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

interface PhotoViewerProps {
  fotos: readonly string[];
  /** Índice abierto, o null si está cerrado. */
  indice: number | null;
  onCambiar: (indice: number | null) => void;
}

const BOTON = "absolute flex h-11 w-11 items-center justify-center rounded-full bg-black/50 text-white";

/**
 * Foto a pantalla completa con anterior/siguiente. Es un Dialog de Radix
 * para que funcione también dentro de la hoja inferior del móvil.
 * El fondo es negro (como cualquier visor de fotos) en claro y en oscuro.
 */
export function PhotoViewer({ fotos, indice, onCambiar }: PhotoViewerProps) {
  const abierto = indice !== null && indice < fotos.length;
  const i = indice ?? 0;
  return (
    <DialogPrimitive.Root open={abierto} onOpenChange={v => { if (!v) onCambiar(null); }}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[300] bg-black/95" />
        <DialogPrimitive.Content className="fixed inset-0 z-[300] flex items-center justify-center outline-none"
          onClick={() => onCambiar(null)}>
          <DialogPrimitive.Title className="sr-only">Foto {i + 1} de {fotos.length}</DialogPrimitive.Title>
          {abierto && <img src={fotos[i]} alt="" className="max-h-full max-w-full object-contain" />}
          <DialogPrimitive.Close className={`${BOTON} right-4 top-4`} aria-label="Cerrar">
            <X className="h-5 w-5" />
          </DialogPrimitive.Close>
          {i > 0 && (
            <button type="button" className={`${BOTON} left-3 top-1/2 -translate-y-1/2`} aria-label="Foto anterior"
              onClick={e => { e.stopPropagation(); onCambiar(i - 1); }}>
              <ChevronLeft className="h-6 w-6" />
            </button>
          )}
          {i < fotos.length - 1 && (
            <button type="button" className={`${BOTON} right-3 top-1/2 -translate-y-1/2`} aria-label="Foto siguiente"
              onClick={e => { e.stopPropagation(); onCambiar(i + 1); }}>
              <ChevronRight className="h-6 w-6" />
            </button>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
