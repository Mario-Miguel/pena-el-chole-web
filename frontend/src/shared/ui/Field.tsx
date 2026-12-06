import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface FieldProps {
  label: ReactNode;
  /** id del control, para enlazar la etiqueta. */
  htmlFor?: string;
  help?: ReactNode;
  error?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** Etiqueta + control + ayuda/error. Usar con Input/Select/Textarea de components/ui. */
export function Field({ label, htmlFor, help, error, className, children }: FieldProps) {
  return (
    <div className={cn("field", className)}>
      <label htmlFor={htmlFor} className="label">{label}</label>
      {children}
      {error ? <p className="field-error">{error}</p>
        : help ? <p className="field-hint">{help}</p> : null}
    </div>
  );
}

/** Rejilla de campos: 1 columna en móvil, `columnas` desde sm. */
export function FieldRow({ columns = 2, children, className }: { columns?: 2 | 3 | 4; children: ReactNode; className?: string }) {
  const cols = { 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4" }[columns];
  return <div className={cn("grid grid-cols-1 gap-3", cols, className)}>{children}</div>;
}
