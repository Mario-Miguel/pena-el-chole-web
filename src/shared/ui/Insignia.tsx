import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { fondoTono, type Tono } from "./Estadistica";

/** Etiqueta pequeña de estado ("Entregado", "Externo"...). */
export function Insignia({ tono = "neutro", children, className }: { tono?: Tono; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold", fondoTono[tono], className)}>
      {children}
    </span>
  );
}
