import { useState } from "react";
import { Beer, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Campo, DialogoAdaptable } from "@/shared/ui";
import { euros } from "@/shared/lib/formato";

interface PrecioCervezaProps {
  precio: number;
  /** null = solo lectura. */
  onGuardar: ((precio: number) => void) | null;
}

/** Tarjeta con el precio por cerveza; quien puede, lo cambia en un diálogo. */
export function PrecioCerveza({ precio, onGuardar }: PrecioCervezaProps) {
  const [borrador, setBorrador] = useState<string | null>(null);

  const guardar = () => {
    const valor = parseFloat((borrador ?? "").replace(",", "."));
    if (!isNaN(valor) && valor > 0) onGuardar?.(valor);
    setBorrador(null);
  };

  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-primary px-4 py-3 text-primary-foreground shadow-lg md:px-6 md:py-4">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-foreground/10">
          <Beer className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-primary-foreground/60">Precio por cerveza</p>
          <p className="text-2xl font-black tabular-nums">{euros(precio)}</p>
        </div>
      </div>
      {onGuardar && (
        <button type="button" aria-label="Cambiar precio"
          onClick={() => setBorrador(precio.toString().replace(".", ","))}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-foreground/10 transition-colors hover:bg-primary-foreground/20">
          <Pencil className="h-4 w-4" />
        </button>
      )}

      <DialogoAdaptable
        abierto={borrador !== null}
        onCambiar={abierto => { if (!abierto) setBorrador(null); }}
        titulo="Precio por cerveza"
        ancho="sm"
        pie={<>
          <Button variant="outline" onClick={() => setBorrador(null)}>Cancelar</Button>
          <Button onClick={guardar}>Guardar</Button>
        </>}
      >
        <Campo etiqueta="Precio (€)" htmlFor="precio-cerveza">
          <Input id="precio-cerveza" inputMode="decimal" autoFocus value={borrador ?? ""}
            onChange={e => setBorrador(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") guardar(); }} />
        </Campo>
      </DialogoAdaptable>
    </div>
  );
}
