import { useState } from "react";
import { FileDown } from "lucide-react";
import { api } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Campo, DialogoAdaptable, FilaCampos } from "@/shared/ui";
import { avisarError } from "@/shared/lib/avisos";

interface DialogoExportarExcelProps {
  abierto: boolean;
  onCambiar: (abierto: boolean) => void;
}

/** Descarga el informe de contabilidad en Excel para un periodo (por defecto, el año en curso). */
export function DialogoExportarExcel({ abierto, onCambiar }: DialogoExportarExcelProps) {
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
      avisarError(e, "No se pudo generar el Excel");
    } finally {
      setDescargando(false);
    }
  };

  return (
    <DialogoAdaptable abierto={abierto} onCambiar={onCambiar} titulo="Exportar a Excel"
      descripcion="Resumen, movimientos, gastos, cuotas, cerveza y lotería del periodo."
      pie={<>
        <Button variant="outline" onClick={() => onCambiar(false)}>Cancelar</Button>
        <Button onClick={descargar} disabled={!valido || descargando}>
          <FileDown /> {descargando ? "Generando..." : "Descargar"}
        </Button>
      </>}>
      <FilaCampos>
        <Campo etiqueta="Desde" htmlFor="excel-desde">
          <Input id="excel-desde" type="date" value={desde} onChange={e => setDesde(e.target.value)} />
        </Campo>
        <Campo etiqueta="Hasta" htmlFor="excel-hasta" error={desde && hasta && desde > hasta ? "Tiene que ir después de «Desde»" : undefined}>
          <Input id="excel-hasta" type="date" value={hasta} onChange={e => setHasta(e.target.value)} />
        </Campo>
      </FilaCampos>
    </DialogoAdaptable>
  );
}
