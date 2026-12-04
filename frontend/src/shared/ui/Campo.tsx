import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface CampoProps {
  etiqueta: ReactNode;
  /** id del control, para enlazar la etiqueta. */
  htmlFor?: string;
  ayuda?: ReactNode;
  error?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** Etiqueta + control + ayuda/error. Usar con Input/Select/Textarea de components/ui. */
export function Campo({ etiqueta, htmlFor, ayuda, error, className, children }: CampoProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="block text-xs font-semibold text-muted-foreground">{etiqueta}</label>
      {children}
      {error ? <p className="text-xs text-destructive">{error}</p>
        : ayuda ? <p className="text-[11px] text-muted-foreground">{ayuda}</p> : null}
    </div>
  );
}

/** Rejilla de campos: 1 columna en móvil, `columnas` desde sm. */
export function FilaCampos({ columnas = 2, children, className }: { columnas?: 2 | 3 | 4; children: ReactNode; className?: string }) {
  const cols = { 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4" }[columnas];
  return <div className={cn("grid grid-cols-1 gap-3", cols, className)}>{children}</div>;
}
