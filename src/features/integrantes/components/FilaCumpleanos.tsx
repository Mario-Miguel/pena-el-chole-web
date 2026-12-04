import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Insignia } from "@/shared/ui";
import { cn } from "@/lib/utils";
import type { Integrante } from "../tipos";
import { inicial } from "@/shared/lib/nombres";
import { edadActual, fechaCumpleLarga } from "../logica";

interface FilaCumpleanosProps {
  integrante: Integrante;
  /** Días hasta el cumpleaños (0 = hoy), `null` sin fecha. */
  dias: number | null;
  /** Si llega, se muestra el botón de editar la fecha. */
  onEditar?: () => void;
}

export function FilaCumpleanos({ integrante, dias, onEditar }: FilaCumpleanosProps) {
  const esHoy = dias === 0;
  const edad = edadActual(integrante.fecha_nacimiento);
  return (
    <div className={cn(
      "flex items-center gap-3 rounded-xl border px-3 py-2.5 sm:px-4",
      esHoy ? "border-aviso/40 bg-aviso/10" : "border-border bg-card",
    )}>
      <div className={cn(
        "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold",
        esHoy ? "bg-aviso text-aviso-foreground" : "bg-primary/10 text-marca",
      )}>
        {esHoy ? "🎂" : inicial(integrante.nombre)}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-foreground">{integrante.nombre}</p>
        {integrante.fecha_nacimiento ? (
          <p className="text-xs text-muted-foreground">
            {fechaCumpleLarga(integrante.fecha_nacimiento, false)}
            {edad !== null && <span className="ml-1 opacity-70">· {edad} años</span>}
          </p>
        ) : (
          <p className="text-xs italic text-muted-foreground">Sin fecha</p>
        )}
      </div>
      {dias !== null && (
        <Insignia tono={esHoy ? "aviso" : dias <= 7 ? "marca" : "neutro"} className="shrink-0">
          {esHoy ? "¡Hoy! 🎉" : `${dias}d`}
        </Insignia>
      )}
      {onEditar && (
        <Button size="icon" variant="ghost" onClick={onEditar} className="h-8 w-8 shrink-0 text-muted-foreground"
          aria-label={`Editar fecha de nacimiento de ${integrante.nombre}`}>
          <Pencil className="h-3.5 w-3.5" />
        </Button>
      )}
    </div>
  );
}
