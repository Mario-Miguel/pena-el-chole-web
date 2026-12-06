import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { AlertTriangle, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Spinner centrado para cargas de página o sección. */
export function Loading({ text, className }: { text?: string; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 py-12", className)} role="status">
      <div className="spinner" />
      {text && <p className="muted-text">{text}</p>}
    </div>
  );
}

interface EmptyStateProps {
  icon?: LucideIcon;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon: Icono = Inbox, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}>
      <div className="icon-box mb-3 h-14 w-14 rounded-full">
        <Icono className="h-7 w-7" />
      </div>
      <p className="font-semibold text-foreground">{title}</p>
      {description && <p className="muted-text mt-1 max-w-xs">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Error de carga con botón de reintentar (para `isError` de React Query). */
export function LoadError({ error, onRetry }: { error?: unknown; onRetry?: () => void }) {
  const mensaje = error instanceof Error ? error.message : "No se pudieron cargar los datos.";
  return (
    <EmptyState
      icon={AlertTriangle}
      title="Algo ha fallado"
      description={mensaje}
      action={onRetry && <Button variant="outline" onClick={onRetry}>Reintentar</Button>}
    />
  );
}
