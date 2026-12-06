import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/shared/ui";
import { cn } from "@/lib/utils";
import type { MemberCategory, Member } from "../types";
import { CATEGORIES } from "../logic";

interface MoveCategoryDialogProps {
  /** Integrante a mover; `null` = cerrado. */
  integrante: Member | null;
  onCerrar: () => void;
  onMover: (categoria: MemberCategory) => Promise<void>;
}

/** Elige la nueva categoría de un integrante. */
export function MoveCategoryDialog({ integrante, onCerrar, onMover }: MoveCategoryDialogProps) {
  const [nueva, setNueva] = useState<MemberCategory>("");
  const [guardando, setGuardando] = useState(false);

  useEffect(() => { if (integrante) setNueva(integrante.categoria ?? ""); }, [integrante]);

  const mover = async () => {
    if (!nueva || guardando) return;
    setGuardando(true);
    try { await onMover(nueva); } finally { setGuardando(false); }
  };

  return (
    <ResponsiveDialog
      open={!!integrante}
      onOpenChange={abierto => { if (!abierto) onCerrar(); }}
      title="Cambiar categoría"
      description={integrante?.nombre}
      width="sm"
      footer={<>
        <Button variant="outline" onClick={onCerrar}>Cancelar</Button>
        <Button onClick={() => void mover()} disabled={!nueva || nueva === integrante?.categoria || guardando}>
          {guardando ? "Moviendo…" : "Mover"}
        </Button>
      </>}
    >
      <div className="space-y-2" role="radiogroup">
        {CATEGORIES.map(cat => {
          const elegida = nueva === cat.clave;
          return (
            <button key={cat.clave} type="button" role="radio" aria-checked={elegida}
              onClick={() => setNueva(cat.clave)}
              className={cn(
                "flex min-h-11 w-full items-center gap-3 rounded-xl border-2 px-4 py-2.5 text-left transition-colors",
                elegida ? "border-primary bg-primary/5" : "border-border hover:bg-muted",
              )}>
              <span className="text-lg" aria-hidden>{cat.emoji}</span>
              <span className={cn("text-sm font-semibold", elegida ? "text-brand" : "text-foreground")}>{cat.etiqueta}</span>
              {integrante?.categoria === cat.clave && (
                <span className="ml-auto text-xs font-medium text-muted-foreground">Actual</span>
              )}
            </button>
          );
        })}
      </div>
    </ResponsiveDialog>
  );
}
