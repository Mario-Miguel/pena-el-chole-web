import { Beer, Loader2, Save } from "lucide-react";
import { euros } from "@/shared/lib/formato";

interface BarraPendientesProps {
  total: number;
  precio: number;
  guardando: boolean;
  onGuardar: () => void;
}

/** Barra fija encima de la navegación inferior con las cervezas sin guardar. */
export function BarraPendientes({ total, precio, guardando, onGuardar }: BarraPendientesProps) {
  if (total === 0) return null;
  return (
    <div className="fixed inset-x-0 bottom-20 z-30 px-3 animate-in slide-in-from-bottom-8 fade-in md:bottom-6">
      <div className="mx-auto flex max-w-2xl items-center gap-2 rounded-2xl bg-primary px-4 py-2.5 text-primary-foreground shadow-xl">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5">
            <Beer className="h-4 w-4" />
            <span className="text-lg font-bold">{total}</span>
            <span className="text-sm text-primary-foreground/70">pendiente{total !== 1 ? "s" : ""}</span>
          </p>
          <p className="text-xs text-primary-foreground/60">{euros(total * precio)} sin guardar</p>
        </div>
        <button type="button" onClick={onGuardar} disabled={guardando}
          className="flex h-11 shrink-0 items-center gap-2 rounded-xl bg-card px-5 text-sm font-bold text-marca transition-colors hover:bg-card/90 disabled:opacity-60">
          {guardando ? <><Loader2 className="h-4 w-4 animate-spin" /> Guardando…</> : <><Save className="h-4 w-4" /> Guardar</>}
        </button>
      </div>
    </div>
  );
}
