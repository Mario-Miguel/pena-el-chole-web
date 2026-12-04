import { cn } from "@/lib/utils";

const TONOS = { marca: "bg-primary", aviso: "bg-aviso", peligro: "bg-destructive", exito: "bg-exito" } as const;
const ALTOS = { fina: "h-1.5", media: "h-2", gruesa: "h-3" } as const;

export type TonoBarra = keyof typeof TONOS;

interface BarraProgresoProps {
  /** 0–100 (se recorta). */
  pct: number;
  tono?: TonoBarra;
  alto?: keyof typeof ALTOS;
  /** Para el margen o el ancho; con `bg-…` se cambia el color del fondo. */
  className?: string;
}

/** Barra horizontal de progreso con los colores del theme. */
export function BarraProgreso({ pct, tono = "marca", alto = "media", className }: BarraProgresoProps) {
  const valor = Math.min(100, Math.max(0, pct));
  return (
    <div className={cn("overflow-hidden rounded-full bg-muted", ALTOS[alto], className)} role="progressbar"
      aria-valuenow={Math.round(valor)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn("h-full rounded-full transition-all duration-500", TONOS[tono])} style={{ width: `${valor}%` }} />
    </div>
  );
}
