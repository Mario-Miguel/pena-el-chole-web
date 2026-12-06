import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type Tone = "neutral" | "brand" | "success" | "warning" | "danger" | "info";

// Clases .tone-* de src/styles/badges.css
const TONOS: Record<Tone, string> = {
  neutral: "tone-neutral", brand: "tone-brand", success: "tone-success",
  warning: "tone-warning", danger: "tone-danger", info: "tone-info",
};
export const toneText: Record<Tone, string> = {
  neutral: "text-foreground", brand: "text-brand", success: "text-success",
  warning: "text-warning", danger: "text-destructive", info: "text-info",
};

interface StatProps {
  label: ReactNode;
  value: ReactNode;
  detail?: ReactNode;
  icon?: LucideIcon;
  tone?: Tone;
  className?: string;
}

/** Tarjeta de cifra (KPI). Se usan dentro de <StatGrid>. */
export function Stat({ label, value, detail, icon: Icono, tone = "brand", className }: StatProps) {
  return (
    <div className={cn("card p-3 shadow-none md:p-4", className)}>
      <div className="flex items-center gap-2">
        {Icono && (
          <span className={cn("flex h-7 w-7 items-center justify-center rounded-lg", TONOS[tone])}>
            <Icono className="h-4 w-4" />
          </span>
        )}
        <p className="truncate text-xs font-semibold text-muted-foreground">{label}</p>
      </div>
      <p className={cn("numeric mt-1.5 text-lg md:text-2xl", toneText[tone])}>{value}</p>
      {detail && <p className="hint mt-0.5">{detail}</p>}
    </div>
  );
}

/** 2 columnas en móvil, hasta 4 en escritorio. */
export function StatGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid grid-cols-2 gap-2 md:gap-3 lg:grid-cols-4", className)}>{children}</div>;
}

/** Fondo y texto suaves de un tono, para badges y avisos. */
export const toneBg = TONOS;
