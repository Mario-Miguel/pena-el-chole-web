import { useState } from "react";
import { Archive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Campo, DialogoAdaptable } from "@/shared/ui";

interface DialogoArchivarProps {
  abierto: boolean;
  onCambiar: (abierto: boolean) => void;
  totalCervezas: number;
  archivando: boolean;
  onArchivar: (anio: number) => void;
}

/** Cierre del año: guarda el resumen y archiva consumos y pagos. */
export function DialogoArchivar({ abierto, onCambiar, totalCervezas, archivando, onArchivar }: DialogoArchivarProps) {
  const [anio, setAnio] = useState(new Date().getFullYear().toString());

  return (
    <DialogoAdaptable
      abierto={abierto}
      onCambiar={onCambiar}
      titulo="Archivar cervezas"
      descripcion="Se guardará un resumen del año y las cervezas y pagos actuales se archivarán: los contadores vuelven a 0 (incluido el inventario de consumo)."
      ancho="sm"
      pie={
        <Button size="lg" disabled={archivando}
          onClick={() => onArchivar(parseInt(anio.trim(), 10) || new Date().getFullYear())}
          className="bg-aviso text-aviso-foreground hover:bg-aviso/90">
          <Archive /> Archivar "Archivo cerveza {anio}"
        </Button>
      }
    >
      <div className="space-y-4 pb-2">
        <Campo etiqueta="Año" htmlFor="anio-archivo">
          <Input id="anio-archivo" inputMode="numeric" value={anio} onChange={e => setAnio(e.target.value)} placeholder="Ej: 2025" />
        </Campo>
        <div className="rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">
          <p className="mb-1 font-semibold text-foreground">Resumen a archivar:</p>
          <p>{totalCervezas} cervezas en total</p>
        </div>
      </div>
    </DialogoAdaptable>
  );
}
