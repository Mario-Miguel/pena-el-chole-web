import { useState } from "react";
import { FileDown } from "lucide-react";
import { api } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, ResponsiveDialog, FieldRow } from "@/shared/ui";
import { notifyError } from "@/shared/lib/toasts";

interface ExcelExportDialogProps {
  abierto: boolean;
  onCambiar: (abierto: boolean) => void;
}

/** Descarga el informe de contabilidad en Excel para un periodo (por defecto, el año en curso). */
export function ExcelExportDialog({ abierto, onCambiar }: ExcelExportDialogProps) {
  const anio = new Date().getFullYear();
  const [desde, setDesde] = useState(`${anio}-01-01`);
  const [hasta, setHasta] = useState(`${anio}-12-31`);
  const [descargando, setDescargando] = useState(false);
  const valido = !!desde && !!hasta && desde <= hasta;

  const descargar = async () => {
    setDescargando(true);
    try {
      const { blob, nombre } = await api.informes.contabilidad({ desde, hasta });
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = nombre || `contabilidad-${desde}-a-${hasta}.xlsx`;
      enlace.click();
      URL.revokeObjectURL(url);
      onCambiar(false);
    } catch (e) {
      notifyError(e, "No se pudo generar el Excel");
    } finally {
      setDescargando(false);
    }
  };

  return (
    <ResponsiveDialog open={abierto} onOpenChange={onCambiar} title="Exportar a Excel"
      description="Resumen, movimientos, gastos, cuotas, cerveza y lotería del periodo."
      footer={<>
        <Button variant="outline" onClick={() => onCambiar(false)}>Cancelar</Button>
        <Button onClick={descargar} disabled={!valido || descargando}>
          <FileDown /> {descargando ? "Generando..." : "Descargar"}
        </Button>
      </>}>
      <FieldRow>
        <Field label="Desde" htmlFor="excel-desde">
          <Input id="excel-desde" type="date" value={desde} onChange={e => setDesde(e.target.value)} />
        </Field>
        <Field label="Hasta" htmlFor="excel-hasta" error={desde && hasta && desde > hasta ? "Tiene que ir después de «Desde»" : undefined}>
          <Input id="excel-hasta" type="date" value={hasta} onChange={e => setHasta(e.target.value)} />
        </Field>
      </FieldRow>
    </ResponsiveDialog>
  );
}
