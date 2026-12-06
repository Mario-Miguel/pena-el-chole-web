import { Button } from "@/components/ui/button";
import { ResponsiveDialog, StatusBadge } from "@/shared/ui";
import { cn } from "@/lib/utils";

interface TypePickerProps {
  /** Nombre de la persona; null = cerrado. */
  nombre: string | null;
  tipos: readonly string[];
  ultimoTipo: string | null;
  /** Tipos ya apuntados (sin guardar) a esta persona. */
  pendientes: ReadonlyArray<string | null>;
  onElegir: (tipo: string) => void;
  onCerrar: () => void;
}

/** Hoja para elegir el tipo de cerveza. Se puede tocar varias veces seguidas. */
export function TypePicker({ nombre, tipos, ultimoTipo, pendientes, onElegir, onCerrar }: TypePickerProps) {
  const cuantas = (tipo: string) => pendientes.filter(t => t === tipo).length;

  return (
    <ResponsiveDialog
      open={nombre !== null}
      onOpenChange={abierto => { if (!abierto) onCerrar(); }}
      title={`Cervezas de ${nombre ?? ""}`}
      description="Toca para añadir cervezas 🍺"
      width="sm"
      footer={<Button size="lg" onClick={onCerrar}>Listo{pendientes.length > 0 && ` (+${pendientes.length})`}</Button>}
    >
      <div className="grid grid-cols-2 gap-2 pb-2">
        {tipos.map(tipo => {
          const n = cuantas(tipo);
          return (
            <button
              key={tipo}
              type="button"
              onClick={() => onElegir(tipo)}
              className={cn(
                "relative flex min-h-14 flex-col items-center justify-center rounded-xl border px-3 py-2 text-sm font-semibold transition-transform active:scale-95",
                n > 0 ? "border-primary bg-primary/10 text-brand" : "border-border bg-card text-foreground hover:bg-muted",
              )}
            >
              <span className="line-clamp-2 text-center">+ {tipo}</span>
              {tipo === ultimoTipo && <span className="text-[10px] font-normal text-muted-foreground">la última</span>}
              {n > 0 && <StatusBadge tone="warning" className="absolute -right-1.5 -top-1.5">+{n}</StatusBadge>}
            </button>
          );
        })}
      </div>
    </ResponsiveDialog>
  );
}
