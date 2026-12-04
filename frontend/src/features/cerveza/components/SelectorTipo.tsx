import { Button } from "@/components/ui/button";
import { DialogoAdaptable, Insignia } from "@/shared/ui";
import { cn } from "@/lib/utils";

interface SelectorTipoProps {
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
export function SelectorTipo({ nombre, tipos, ultimoTipo, pendientes, onElegir, onCerrar }: SelectorTipoProps) {
  const cuantas = (tipo: string) => pendientes.filter(t => t === tipo).length;

  return (
    <DialogoAdaptable
      abierto={nombre !== null}
      onCambiar={abierto => { if (!abierto) onCerrar(); }}
      titulo={`Cervezas de ${nombre ?? ""}`}
      descripcion="Toca para añadir cervezas 🍺"
      ancho="sm"
      pie={<Button size="lg" onClick={onCerrar}>Listo{pendientes.length > 0 && ` (+${pendientes.length})`}</Button>}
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
                n > 0 ? "border-primary bg-primary/10 text-marca" : "border-border bg-card text-foreground hover:bg-muted",
              )}
            >
              <span className="line-clamp-2 text-center">+ {tipo}</span>
              {tipo === ultimoTipo && <span className="text-[10px] font-normal text-muted-foreground">la última</span>}
              {n > 0 && <Insignia tono="aviso" className="absolute -right-1.5 -top-1.5">+{n}</Insignia>}
            </button>
          );
        })}
      </div>
    </DialogoAdaptable>
  );
}
