import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface ContadorProps {
  valor: number;
  onCambiar: (valor: number) => void;
  min?: number;
  max?: number;
  etiqueta?: string;
  /** "grande": botones de 40px y el + relleno, para apuntar deprisa con el pulgar. */
  tamano?: "normal" | "grande";
  className?: string;
}

/** Selector − n + (talonarios por persona, unidades...). Botones de 32px para el dedo. */
export function Contador({ valor, onCambiar, min = 0, max = Infinity, etiqueta, tamano = "normal", className }: ContadorProps) {
  const grande = tamano === "grande";
  const boton = cn(
    "flex items-center justify-center border transition-colors disabled:cursor-not-allowed disabled:opacity-30",
    grande ? "h-10 w-10 rounded-xl" : "h-8 w-8 rounded-lg",
  );
  const icono = grande ? "h-4 w-4" : "h-3.5 w-3.5";
  return (
    <div className={cn("flex items-center gap-1", className)} role="group" aria-label={etiqueta}>
      <button type="button" className={cn(boton, "border-border text-muted-foreground hover:bg-destructive/10 hover:text-destructive")}
        onClick={() => onCambiar(Math.max(min, valor - 1))} disabled={valor <= min} aria-label="Quitar uno">
        <Minus className={icono} />
      </button>
      <span className={cn(
        "text-center font-black tabular-nums",
        grande ? "w-8 text-base" : "w-7 text-sm",
        valor > 0 ? "text-marca" : "text-muted-foreground",
      )}>{valor}</span>
      <button type="button"
        className={cn(boton, grande
          ? "border-primary bg-primary text-primary-foreground hover:bg-primary/90"
          : "border-border text-muted-foreground hover:bg-exito/10 hover:text-exito")}
        onClick={() => onCambiar(Math.min(max, valor + 1))} disabled={valor >= max} aria-label="Añadir uno">
        <Plus className={icono} />
      </button>
    </div>
  );
}
