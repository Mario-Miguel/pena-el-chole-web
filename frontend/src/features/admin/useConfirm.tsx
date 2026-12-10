import { useState, type ReactNode } from "react";
import { ConfirmDialog } from "@/shared/ui";

interface Peticion {
  message: ReactNode;
  confirmText?: string;
  variant?: "destructive" | "default";
  run: () => void | Promise<void>;
}

/**
 * Confirmación con `ConfirmDialog` sin repetir su estado en cada componente:
 *
 *   const { confirm, dialog } = useConfirm();
 *   confirm({ message: "¿Vaciar el log?", run: vaciar });
 *   return <>{…}{dialog}</>;
 */
export function useConfirm() {
  const [peticion, setPeticion] = useState<Peticion | null>(null);

  const dialog = (
    <ConfirmDialog
      open={!!peticion}
      message={peticion?.message}
      confirmText={peticion?.confirmText}
      variant={peticion?.variant}
      onCancel={() => setPeticion(null)}
      onConfirm={() => {
        const actual = peticion;
        setPeticion(null);
        void actual?.run();
      }}
    />
  );

  return { confirm: setPeticion as (p: Peticion) => void, dialog };
}
