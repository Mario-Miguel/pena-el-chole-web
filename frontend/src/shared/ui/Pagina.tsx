import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import HelpIcon from "@/components/layout/HelpIcon";
import { cn } from "@/lib/utils";

interface PaginaProps {
  titulo: ReactNode;
  descripcion?: ReactNode;
  icono?: LucideIcon;
  /** Botones de la cabecera. En móvil pasan debajo del título a todo el ancho. */
  acciones?: ReactNode;
  /** Sección de Ayuda (ver HelpIcon). `true` la detecta por la ruta. */
  ayuda?: string | boolean;
  /** Ancho máximo del contenido. Por defecto "lg" (max-w-5xl). */
  ancho?: "md" | "lg" | "xl" | "completo";
  className?: string;
  children: ReactNode;
}

const ANCHOS = { md: "max-w-3xl", lg: "max-w-5xl", xl: "max-w-7xl", completo: "max-w-none" } as const;

/**
 * Contenedor estándar de una página: márgenes, ancho máximo y cabecera.
 * Todas las páginas migradas empiezan por aquí para que se vean iguales.
 */
export function Pagina({ titulo, descripcion, icono: Icono, acciones, ayuda, ancho = "lg", className, children }: PaginaProps) {
  return (
    <div className={cn("mx-auto w-full px-3 py-4 sm:px-4 md:py-6 space-y-4 md:space-y-6", ANCHOS[ancho], className)}>
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 min-w-0">
          {Icono && (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-marca">
              <Icono className="h-5 w-5" />
            </div>
          )}
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-xl font-black text-foreground md:text-2xl">
              <span className="truncate">{titulo}</span>
              {ayuda && <HelpIcon section={typeof ayuda === "string" ? ayuda : undefined} />}
            </h1>
            {descripcion && <p className="text-sm text-muted-foreground">{descripcion}</p>}
          </div>
        </div>
        {acciones && <div className="flex flex-wrap gap-2 [&>*]:flex-1 sm:[&>*]:flex-none">{acciones}</div>}
      </header>
      {children}
    </div>
  );
}
