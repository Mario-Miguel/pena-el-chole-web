import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { DialogoAdaptable } from "@/shared/ui";
import { cn } from "@/lib/utils";
import type { CategoriaIntegrante, Integrante } from "../tipos";
import { CATEGORIAS } from "../logica";

interface DialogoMoverCategoriaProps {
  /** Integrante a mover; `null` = cerrado. */
  integrante: Integrante | null;
  onCerrar: () => void;
  onMover: (categoria: CategoriaIntegrante) => Promise<void>;
}

/** Elige la nueva categoría de un integrante. */
export function DialogoMoverCategoria({ integrante, onCerrar, onMover }: DialogoMoverCategoriaProps) {
  const [nueva, setNueva] = useState<CategoriaIntegrante>("");
  const [guardando, setGuardando] = useState(false);

  useEffect(() => { if (integrante) setNueva(integrante.categoria ?? ""); }, [integrante]);

  const mover = async () => {
    if (!nueva || guardando) return;
    setGuardando(true);
    try { await onMover(nueva); } finally { setGuardando(false); }
  };

  return (
    <DialogoAdaptable
      abierto={!!integrante}
      onCambiar={abierto => { if (!abierto) onCerrar(); }}
      titulo="Cambiar categoría"
      descripcion={integrante?.nombre}
      ancho="sm"
      pie={<>
        <Button variant="outline" onClick={onCerrar}>Cancelar</Button>
        <Button onClick={() => void mover()} disabled={!nueva || nueva === integrante?.categoria || guardando}>
          {guardando ? "Moviendo…" : "Mover"}
        </Button>
      </>}
    >
      <div className="space-y-2" role="radiogroup">
        {CATEGORIAS.map(cat => {
          const elegida = nueva === cat.clave;
          return (
            <button key={cat.clave} type="button" role="radio" aria-checked={elegida}
              onClick={() => setNueva(cat.clave)}
              className={cn(
                "flex min-h-11 w-full items-center gap-3 rounded-xl border-2 px-4 py-2.5 text-left transition-colors",
                elegida ? "border-primary bg-primary/5" : "border-border hover:bg-muted",
              )}>
              <span className="text-lg" aria-hidden>{cat.emoji}</span>
              <span className={cn("text-sm font-semibold", elegida ? "text-marca" : "text-foreground")}>{cat.etiqueta}</span>
              {integrante?.categoria === cat.clave && (
                <span className="ml-auto text-xs font-medium text-muted-foreground">Actual</span>
              )}
            </button>
          );
        })}
      </div>
    </DialogoAdaptable>
  );
}
