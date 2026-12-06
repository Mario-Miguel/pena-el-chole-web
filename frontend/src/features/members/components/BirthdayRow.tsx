import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/shared/ui";
import { cn } from "@/lib/utils";
import type { Member } from "../types";
import { initial } from "@/shared/lib/names";
import { currentAge, longBirthdayDate } from "../logic";

interface BirthdayRowProps {
  integrante: Member;
  /** Días hasta el cumpleaños (0 = hoy), `null` sin fecha. */
  dias: number | null;
  /** Si llega, se muestra el botón de editar la fecha. */
  onEditar?: () => void;
}

export function BirthdayRow({ integrante, dias, onEditar }: BirthdayRowProps) {
  const esHoy = dias === 0;
  const edad = currentAge(integrante.fecha_nacimiento);
  return (
    <div className={cn(
      "flex items-center gap-3 rounded-xl border px-3 py-2.5 sm:px-4",
      esHoy ? "border-warning/40 bg-warning/10" : "border-border bg-card",
    )}>
      <div className={cn(
        "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold",
        esHoy ? "bg-warning text-warning-foreground" : "bg-primary/10 text-brand",
      )}>
        {esHoy ? "🎂" : initial(integrante.nombre)}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-foreground">{integrante.nombre}</p>
        {integrante.fecha_nacimiento ? (
          <p className="text-xs text-muted-foreground">
            {longBirthdayDate(integrante.fecha_nacimiento, false)}
            {edad !== null && <span className="ml-1 opacity-70">· {edad} años</span>}
          </p>
        ) : (
          <p className="text-xs italic text-muted-foreground">Sin fecha</p>
        )}
      </div>
      {dias !== null && (
        <StatusBadge tone={esHoy ? "warning" : dias <= 7 ? "brand" : "neutral"} className="shrink-0">
          {esHoy ? "¡Hoy! 🎉" : `${dias}d`}
        </StatusBadge>
      )}
      {onEditar && (
        <Button size="icon" variant="ghost" onClick={onEditar} className="shrink-0 text-muted-foreground"
          aria-label={`Editar fecha de nacimiento de ${integrante.nombre}`}>
          <Pencil className="h-3.5 w-3.5" />
        </Button>
      )}
    </div>
  );
}
