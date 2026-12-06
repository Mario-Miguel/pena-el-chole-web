import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SectionProps {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** Sin padding interno (para listas o tablas que llegan al borde). */
  noPadding?: boolean;
  className?: string;
  children?: ReactNode;
}

/** Tarjeta de contenido: el bloque básico de todas las páginas. */
export function Section({ title, description, actions, noPadding, className, children }: SectionProps) {
  return (
    <section className={cn("card", className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-2 px-4 pt-4">
          <div className="min-w-0">
            {title && <h2 className="section-title">{title}</h2>}
            {description && <p className="hint mt-0.5">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
        </div>
      )}
      <div className={cn(!noPadding && "p-4", noPadding && (title || actions) && "pt-3")}>{children}</div>
    </section>
  );
}
