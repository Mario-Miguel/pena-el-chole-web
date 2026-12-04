import { memo } from "react";
import { Eraser } from "lucide-react";
import { AvatarIntegrante, Contador, Insignia } from "@/shared/ui";
import { euros } from "@/shared/lib/formato";
import { cn } from "@/lib/utils";
import type { CuentaCerveza } from "../tipos";

interface FilaCervezaProps {
  cuenta: CuentaCerveza;
  precio: number;
  avatarUrl: string | null;
  medalla: string | null;
  /** Cervezas apuntadas sin guardar. */
  pendientes: number;
  onSumar: (cuenta: CuentaCerveza) => void;
  onRestar: (cuenta: CuentaCerveza) => void;
  onLimpiar: (cuenta: CuentaCerveza) => void;
  /** Resalta la fila (invitados). */
  destacada?: boolean;
}

/** Una persona en la lista de consumo: − n + y borrar. */
function FilaCervezaBase({
  cuenta, precio, avatarUrl, medalla, pendientes, onSumar, onRestar, onLimpiar, destacada,
}: FilaCervezaProps) {
  const mostradas = cuenta.cervezas + pendientes;

  return (
    <div className={cn(
      "flex items-center gap-2 rounded-2xl border bg-card px-3 py-2.5 shadow-sm",
      destacada ? "border-primary/30 ring-1 ring-primary/10" : "border-border",
      pendientes > 0 && "border-aviso/50",
    )}>
      <div className="relative shrink-0">
        <AvatarIntegrante nombre={cuenta.nombre} url={avatarUrl} tamano="md" />
        {medalla && <span className="absolute -bottom-1 -right-1 text-base leading-none" aria-hidden>{medalla}</span>}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-foreground sm:text-base">{cuenta.nombre}</p>
        {mostradas > 0 && (
          <p className="truncate text-xs text-muted-foreground">
            <span className="hidden sm:inline">{mostradas} × {euros(precio)} = </span>
            <span className="font-bold text-marca">{euros(mostradas * precio)}</span>
          </p>
        )}
        {pendientes > 0 && <Insignia tono="aviso" className="mt-0.5">+{pendientes} sin guardar</Insignia>}
      </div>

      <Contador
        valor={mostradas}
        onCambiar={v => (v > mostradas ? onSumar(cuenta) : onRestar(cuenta))}
        etiqueta={`Cervezas de ${cuenta.nombre}`}
        tamano="grande"
        className="shrink-0"
      />

      <button
        type="button"
        onClick={() => onLimpiar(cuenta)}
        disabled={mostradas === 0}
        aria-label={`Borrar las cervezas de ${cuenta.nombre}`}
        title="Limpiar cervezas"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-aviso/10 hover:text-aviso disabled:opacity-30"
      >
        <Eraser className="h-4 w-4" />
      </button>
    </div>
  );
}

export const FilaCerveza = memo(FilaCervezaBase);
