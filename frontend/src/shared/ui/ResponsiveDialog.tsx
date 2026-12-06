import type { ReactNode } from "react";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle,
} from "@/components/ui/drawer";
import { useIsMobileScreen } from "@/shared/hooks/useMediaQuery";
import { cn } from "@/lib/utils";

interface ResponsiveDialogProps {
  open: boolean;
  onOpenChange: (abierto: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  /** Botones de abajo (Cancelar / Guardar). En móvil quedan fijos al fondo. */
  footer?: ReactNode;
  /** Ancho en escritorio. */
  width?: "sm" | "md" | "lg";
  children: ReactNode;
}

const ANCHOS = { sm: "sm:max-w-md", md: "sm:max-w-lg", lg: "sm:max-w-2xl" } as const;

/**
 * Formularios y detalles: modal centrado en escritorio y hoja inferior
 * (drawer) en móvil, que se maneja mejor con el pulgar y el teclado.
 */
export function ResponsiveDialog({ open, onOpenChange, title, description, footer, width = "md", children }: ResponsiveDialogProps) {
  const esMovil = useIsMobileScreen();

  if (esMovil) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="max-h-[92dvh]">
          <DrawerHeader className="text-left">
            <DrawerTitle>{title}</DrawerTitle>
            {description && <DrawerDescription>{description}</DrawerDescription>}
          </DrawerHeader>
          <div className="overflow-y-auto px-4 pb-2">{children}</div>
          {footer && <DrawerFooter className="pb-safe [&>*]:w-full">{footer}</DrawerFooter>}
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn("max-h-[90vh] overflow-y-auto", ANCHOS[width])}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children}
        {footer && <DialogFooter className="gap-2">{footer}</DialogFooter>}
      </DialogContent>
    </Dialog>
  );
}
