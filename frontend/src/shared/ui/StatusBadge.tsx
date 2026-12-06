import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { toneBg, type Tone } from "./Stat";

/** Etiqueta pequeña de estado ("Entregado", "Externo"...). */
export function StatusBadge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("badge", toneBg[tone], className)}>
      {children}
    </span>
  );
}
