import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import HelpIcon from "@/components/layout/HelpIcon";
import { cn } from "@/lib/utils";

interface PageProps {
  title: ReactNode;
  description?: ReactNode;
  icon?: LucideIcon;
  /** Botones de la cabecera. En móvil pasan debajo del título a todo el ancho. */
  actions?: ReactNode;
  /** Sección de Ayuda (ver HelpIcon). `true` la detecta por la ruta. */
  help?: string | boolean;
  /** Ancho máximo del contenido. Por defecto "lg" (max-w-5xl). */
  width?: "md" | "lg" | "xl" | "full";
  className?: string;
  children: ReactNode;
}

const ANCHOS = { md: "max-w-3xl", lg: "max-w-5xl", xl: "max-w-7xl", full: "max-w-none" } as const;

/**
 * Contenedor estándar de una página: márgenes, ancho máximo y cabecera.
 * Todas las páginas migradas empiezan por aquí para que se vean iguales.
 */
export function Page({ title, description, icon: Icono, actions, help, width = "lg", className, children }: PageProps) {
  return (
    <div className={cn("page", ANCHOS[width], className)}>
      <header className="page-header">
        <div className="flex items-center gap-3 min-w-0">
          {Icono && (
            <div className="icon-box">
              <Icono className="h-5 w-5" />
            </div>
          )}
          <div className="min-w-0">
            <h1 className="page-title flex items-center gap-2">
              <span className="truncate">{title}</span>
              {help && <HelpIcon section={typeof help === "string" ? help : undefined} />}
            </h1>
            {description && <p className="page-subtitle">{description}</p>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap gap-2 [&>*]:flex-1 sm:[&>*]:flex-none">{actions}</div>}
      </header>
      {children}
    </div>
  );
}
