import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SeccionProps {
  titulo?: ReactNode;
  descripcion?: ReactNode;
  acciones?: ReactNode;
  /** Sin padding interno (para listas o tablas que llegan al borde). */
  sinRelleno?: boolean;
  className?: string;
  children?: ReactNode;
}

/** Tarjeta de contenido: el bloque básico de todas las páginas. */
export function Seccion({ titulo, descripcion, acciones, sinRelleno, className, children }: SeccionProps) {
  return (
    <section className={cn("rounded-2xl border border-border bg-card text-card-foreground shadow-sm", className)}>
      {(titulo || acciones) && (
        <div className="flex flex-wrap items-start justify-between gap-2 px-4 pt-4">
          <div className="min-w-0">
            {titulo && <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">{titulo}</h2>}
            {descripcion && <p className="mt-0.5 text-xs text-muted-foreground">{descripcion}</p>}
          </div>
          {acciones && <div className="flex shrink-0 flex-wrap gap-2">{acciones}</div>}
        </div>
      )}
      <div className={cn(!sinRelleno && "p-4", sinRelleno && (titulo || acciones) && "pt-3")}>{children}</div>
    </section>
  );
}
