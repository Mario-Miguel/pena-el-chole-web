import { useState } from "react";
import { Archive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, ResponsiveDialog } from "@/shared/ui";

interface ArchiveDialogProps {
  abierto: boolean;
  onCambiar: (abierto: boolean) => void;
  totalCervezas: number;
  archivando: boolean;
  onArchivar: (anio: number) => void;
}

/** Cierre del año: guarda el resumen y archiva consumos y pagos. */
export function ArchiveDialog({ abierto, onCambiar, totalCervezas, archivando, onArchivar }: ArchiveDialogProps) {
  const [anio, setAnio] = useState(new Date().getFullYear().toString());

  return (
    <ResponsiveDialog
      open={abierto}
      onOpenChange={onCambiar}
      title="Archivar cervezas"
      description="Se guardará un resumen del año y las cervezas y pagos actuales se archivarán: los contadores vuelven a 0 (incluido el inventario de consumo)."
      width="sm"
      footer={
        <Button size="lg" disabled={archivando}
          onClick={() => onArchivar(parseInt(anio.trim(), 10) || new Date().getFullYear())}
          className="bg-warning text-warning-foreground hover:bg-warning/90">
          <Archive /> Archivar "Archivo cerveza {anio}"
        </Button>
      }
    >
      <div className="space-y-4 pb-2">
        <Field label="Año" htmlFor="anio-archivo">
          <Input id="anio-archivo" inputMode="numeric" value={anio} onChange={e => setAnio(e.target.value)} placeholder="Ej: 2025" />
        </Field>
        <div className="rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">
          <p className="mb-1 font-semibold text-foreground">Resumen a archivar:</p>
          <p>{totalCervezas} cervezas en total</p>
        </div>
      </div>
    </ResponsiveDialog>
  );
}
