import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type Tono = "neutro" | "marca" | "exito" | "aviso" | "peligro" | "info";

const TONOS: Record<Tono, string> = {
  neutro: "bg-muted text-muted-foreground",
  marca: "bg-primary/10 text-marca",
  exito: "bg-exito/10 text-exito",
  aviso: "bg-aviso/10 text-aviso",
  peligro: "bg-destructive/10 text-destructive",
  info: "bg-info/10 text-info",
};
export const textoTono: Record<Tono, string> = {
  neutro: "text-foreground", marca: "text-marca", exito: "text-exito",
  aviso: "text-aviso", peligro: "text-destructive", info: "text-info",
};

interface EstadisticaProps {
  etiqueta: ReactNode;
  valor: ReactNode;
  detalle?: ReactNode;
  icono?: LucideIcon;
  tono?: Tono;
  className?: string;
}

/** Tarjeta de cifra (KPI). Se usan dentro de <RejillaEstadisticas>. */
export function Estadistica({ etiqueta, valor, detalle, icono: Icono, tono = "marca", className }: EstadisticaProps) {
  return (
    <div className={cn("rounded-2xl border border-border bg-card p-3 md:p-4", className)}>
      <div className="flex items-center gap-2">
        {Icono && (
          <span className={cn("flex h-7 w-7 items-center justify-center rounded-lg", TONOS[tono])}>
            <Icono className="h-4 w-4" />
          </span>
        )}
        <p className="truncate text-xs font-semibold text-muted-foreground">{etiqueta}</p>
      </div>
      <p className={cn("mt-1.5 text-lg font-black tabular-nums md:text-2xl", textoTono[tono])}>{valor}</p>
      {detalle && <p className="mt-0.5 text-xs text-muted-foreground">{detalle}</p>}
    </div>
  );
}

/** 2 columnas en móvil, hasta 4 en escritorio. */
export function RejillaEstadisticas({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid grid-cols-2 gap-2 md:gap-3 lg:grid-cols-4", className)}>{children}</div>;
}

/** Fondo y texto suaves de un tono, para badges y avisos. */
export const fondoTono = TONOS;
