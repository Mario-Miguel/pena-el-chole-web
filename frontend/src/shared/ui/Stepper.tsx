import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface StepperProps {
  value: number;
  onChange: (valor: number) => void;
  min?: number;
  max?: number;
  label?: string;
  /** "large": botones de 40px y el + relleno, para apuntar deprisa con el pulgar. */
  size?: "normal" | "large";
  className?: string;
}

/** Selector − n + (talonarios por persona, unidades...). Botones de 36–40 px para el dedo. */
export function Stepper({ value, onChange, min = 0, max = Infinity, label, size = "normal", className }: StepperProps) {
  const grande = size === "large";
  const boton = cn("btn shadow-none disabled:opacity-30", grande ? "btn-icon" : "btn-icon-sm");
  const icono = grande ? "h-4 w-4" : "h-3.5 w-3.5";
  return (
    <div className={cn("flex items-center gap-1", className)} role="group" aria-label={label}>
      <button type="button" className={cn(boton, "btn-outline text-muted-foreground hover:bg-destructive/10 hover:text-destructive")}
        onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label="Quitar uno">
        <Minus className={icono} />
      </button>
      <span className={cn(
        "numeric text-center",
        grande ? "w-8 text-base" : "w-7 text-sm",
        value > 0 ? "text-brand" : "text-muted-foreground",
      )}>{value}</span>
      <button type="button"
        className={cn(boton, grande
          ? "btn-primary"
          : "btn-outline text-muted-foreground hover:bg-success/10 hover:text-success")}
        onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label="Añadir uno">
        <Plus className={icono} />
      </button>
    </div>
  );
}
