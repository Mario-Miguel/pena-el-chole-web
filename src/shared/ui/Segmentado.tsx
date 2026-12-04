import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface Opcion<V extends string> { valor: V; etiqueta: ReactNode }

interface SegmentadoProps<V extends string> {
  opciones: readonly Opcion<V>[];
  valor: V;
  onCambiar: (valor: V) => void;
  /** Ocupa todo el ancho (útil en móvil). */
  completo?: boolean;
  className?: string;
}

/** Interruptor de 2–4 opciones (Automático/Manual, Socio/Externo...). */
export function Segmentado<V extends string>({ opciones, valor, onCambiar, completo, className }: SegmentadoProps<V>) {
  return (
    <div role="radiogroup" className={cn("inline-flex gap-0.5 rounded-lg border border-border bg-card p-0.5", completo && "flex w-full", className)}>
      {opciones.map(o => (
        <button key={o.valor} type="button" role="radio" aria-checked={o.valor === valor}
          onClick={() => onCambiar(o.valor)}
          className={cn(
            "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
            completo && "flex-1",
            o.valor === valor ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
          )}>
          {o.etiqueta}
        </button>
      ))}
    </div>
  );
}
