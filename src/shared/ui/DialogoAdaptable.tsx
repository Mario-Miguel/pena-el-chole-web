import type { ReactNode } from "react";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle,
} from "@/components/ui/drawer";
import { useEsMovil } from "@/shared/hooks/useMediaQuery";
import { cn } from "@/lib/utils";

interface DialogoAdaptableProps {
  abierto: boolean;
  onCambiar: (abierto: boolean) => void;
  titulo: ReactNode;
  descripcion?: ReactNode;
  /** Botones de abajo (Cancelar / Guardar). En móvil quedan fijos al fondo. */
  pie?: ReactNode;
  /** Ancho en escritorio. */
  ancho?: "sm" | "md" | "lg";
  children: ReactNode;
}

const ANCHOS = { sm: "sm:max-w-md", md: "sm:max-w-lg", lg: "sm:max-w-2xl" } as const;

/**
 * Formularios y detalles: modal centrado en escritorio y hoja inferior
 * (drawer) en móvil, que se maneja mejor con el pulgar y el teclado.
 */
export function DialogoAdaptable({ abierto, onCambiar, titulo, descripcion, pie, ancho = "md", children }: DialogoAdaptableProps) {
  const esMovil = useEsMovil();

  if (esMovil) {
    return (
      <Drawer open={abierto} onOpenChange={onCambiar}>
        <DrawerContent className="max-h-[92dvh]">
          <DrawerHeader className="text-left">
            <DrawerTitle>{titulo}</DrawerTitle>
            {descripcion && <DrawerDescription>{descripcion}</DrawerDescription>}
          </DrawerHeader>
          <div className="overflow-y-auto px-4 pb-2">{children}</div>
          {pie && <DrawerFooter className="pb-safe [&>*]:w-full">{pie}</DrawerFooter>}
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={abierto} onOpenChange={onCambiar}>
      <DialogContent className={cn("max-h-[90vh] overflow-y-auto", ANCHOS[ancho])}>
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          {descripcion && <DialogDescription>{descripcion}</DialogDescription>}
        </DialogHeader>
        {children}
        {pie && <DialogFooter className="gap-2">{pie}</DialogFooter>}
      </DialogContent>
    </Dialog>
  );
}
