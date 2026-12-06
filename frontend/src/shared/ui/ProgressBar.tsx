import { cn } from "@/lib/utils";

const TONOS = { brand: "bg-primary", warning: "bg-warning", danger: "bg-destructive", success: "bg-success" } as const;
const ALTOS = { thin: "h-1.5", medium: "h-2", thick: "h-3" } as const;

export type ProgressTone = keyof typeof TONOS;

interface ProgressBarProps {
  /** 0–100 (se recorta). */
  pct: number;
  tone?: ProgressTone;
  height?: keyof typeof ALTOS;
  /** Para el margen o el ancho; con `bg-…` se cambia el color del fondo. */
  className?: string;
}

/** Barra horizontal de progreso con los colores del theme. */
export function ProgressBar({ pct, tone = "brand", height = "medium", className }: ProgressBarProps) {
  const valor = Math.min(100, Math.max(0, pct));
  return (
    <div className={cn("overflow-hidden rounded-full bg-muted", ALTOS[height], className)} role="progressbar"
      aria-valuenow={Math.round(valor)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn("h-full rounded-full transition-all duration-500", TONOS[tone])} style={{ width: `${valor}%` }} />
    </div>
  );
}
