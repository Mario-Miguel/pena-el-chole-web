import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Campo, DialogoAdaptable, FilaCampos } from "@/shared/ui";
import { MovimientosCaja } from "../../api";
import { CATEGORIAS_CAJA, type CategoriaCaja } from "../../logica";
import { avisarError } from "@/shared/lib/avisos";

const hoy = () => new Date().toISOString().split("T")[0];

interface Props {
  abierto: boolean;
  onCambiar: (abierto: boolean) => void;
}

/** Alta de un movimiento del libro de caja: cantidad con signo (+ ingreso / − gasto). */
export function NuevoMovimientoCajaDialog({ abierto, onCambiar }: Props) {
  const [fecha, setFecha] = useState(hoy);
  const [categoria, setCategoria] = useState<CategoriaCaja>("otros");
  const [concepto, setConcepto] = useState("");
  const [cantidad, setCantidad] = useState("");
  const crear = MovimientosCaja.useCrear();

  const guardar = async () => {
    if (!concepto || !cantidad || !fecha) return;
    try {
      await crear.mutateAsync({ fecha, concepto, categoria, cantidad: parseFloat(cantidad) });
      setFecha(hoy()); setCategoria("otros"); setConcepto(""); setCantidad("");
      onCambiar(false);
    } catch (e) {
      avisarError(e, "No se ha podido guardar el movimiento");
    }
  };

  return (
    <DialogoAdaptable abierto={abierto} onCambiar={onCambiar} titulo="Nuevo movimiento de caja" ancho="sm"
      pie={<>
        <Button variant="outline" onClick={() => onCambiar(false)}>Cancelar</Button>
        <Button onClick={guardar} disabled={!concepto || !cantidad || !fecha || crear.isPending}>
          {crear.isPending ? "Guardando..." : "Guardar"}
        </Button>
      </>}>
      <div className="space-y-3">
        <FilaCampos>
          <Campo etiqueta="Fecha" htmlFor="caja-fecha">
            <Input id="caja-fecha" type="date" value={fecha} onChange={e => setFecha(e.target.value)} />
          </Campo>
          <Campo etiqueta="Categoría">
            <Select value={categoria} onValueChange={v => setCategoria(v as CategoriaCaja)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(CATEGORIAS_CAJA).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
              </SelectContent>
            </Select>
          </Campo>
        </FilaCampos>
        <Campo etiqueta="Concepto" htmlFor="caja-concepto">
          <Input id="caja-concepto" value={concepto} onChange={e => setConcepto(e.target.value)} placeholder="Concepto" />
        </Campo>
        <Campo etiqueta="Cantidad (€)" htmlFor="caja-cantidad" ayuda="Positiva para ingresos, negativa para gastos.">
          <Input id="caja-cantidad" type="number" step="0.01" value={cantidad}
            onChange={e => setCantidad(e.target.value)} placeholder="Cantidad (+ ingreso / - gasto)" />
        </Campo>
      </div>
    </DialogoAdaptable>
  );
}
