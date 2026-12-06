import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface Opcion<V extends string> { value: V; label: ReactNode }

interface SegmentedControlProps<V extends string> {
  options: readonly Opcion<V>[];
  value: V;
  onChange: (valor: V) => void;
  /** Ocupa todo el ancho (útil en móvil). */
  fullWidth?: boolean;
  className?: string;
}

/** Interruptor de 2–4 opciones (Automático/Manual, Socio/Externo...). */
export function SegmentedControl<V extends string>({ options, value, onChange, fullWidth, className }: SegmentedControlProps<V>) {
  return (
    <div role="radiogroup" className={cn("segmented", fullWidth && "flex w-full", className)}>
      {options.map(o => (
        <button key={o.value} type="button" role="radio" aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn("segmented-option", fullWidth && "flex-1")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
