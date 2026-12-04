import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { AlertTriangle, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Spinner centrado para cargas de página o sección. */
export function Cargando({ texto, className }: { texto?: string; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 py-12", className)} role="status">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
      {texto && <p className="text-sm text-muted-foreground">{texto}</p>}
    </div>
  );
}

interface EstadoVacioProps {
  icono?: LucideIcon;
  titulo: ReactNode;
  descripcion?: ReactNode;
  accion?: ReactNode;
  className?: string;
}

export function EstadoVacio({ icono: Icono = Inbox, titulo, descripcion, accion, className }: EstadoVacioProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}>
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-marca">
        <Icono className="h-7 w-7" />
      </div>
      <p className="font-semibold text-foreground">{titulo}</p>
      {descripcion && <p className="mt-1 max-w-xs text-sm text-muted-foreground">{descripcion}</p>}
      {accion && <div className="mt-4">{accion}</div>}
    </div>
  );
}

/** Error de carga con botón de reintentar (para `isError` de React Query). */
export function ErrorCarga({ error, onReintentar }: { error?: unknown; onReintentar?: () => void }) {
  const mensaje = error instanceof Error ? error.message : "No se pudieron cargar los datos.";
  return (
    <EstadoVacio
      icono={AlertTriangle}
      titulo="Algo ha fallado"
      descripcion={mensaje}
      accion={onReintentar && <Button variant="outline" onClick={onReintentar}>Reintentar</Button>}
    />
  );
}
