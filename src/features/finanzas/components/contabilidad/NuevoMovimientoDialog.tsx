import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Campo, DialogoAdaptable, FilaCampos, Segmentado } from "@/shared/ui";
import { MovimientosCaja } from "../../api";
import { etiquetaCategoria } from "../../logica";
import type { TipoMovimiento } from "../../tipos";
import { avisarError } from "@/shared/lib/avisos";

const CATEGORIAS = ["cuota", "compra", "donacion", "subvencion", "evento", "deuda", "cerveza", "loteria", "ticket", "otros"];
const TIPOS = [
  { valor: "ingreso", etiqueta: "↗ Ingreso" },
  { valor: "gasto", etiqueta: "↙ Gasto" },
] as const;

interface Props {
  abierto: boolean;
  onCambiar: (abierto: boolean) => void;
}

/** Movimiento manual de Contabilidad: se guarda como MovimientoCaja con fuente "manual". */
export function NuevoMovimientoDialog({ abierto, onCambiar }: Props) {
  const [tipo, setTipo] = useState<TipoMovimiento>("ingreso");
  const [cantidad, setCantidad] = useState("");
  const [concepto, setConcepto] = useState("");
  const [categoria, setCategoria] = useState("otros");
  const [usuario, setUsuario] = useState("");
  const [fecha, setFecha] = useState(() => new Date().toISOString().slice(0, 10));
  const [notas, setNotas] = useState("");
  const crear = MovimientosCaja.useCrear();

  const guardar = async () => {
    if (!concepto.trim() || !cantidad) return;
    try {
      await crear.mutateAsync({
        tipo,
        cantidad: parseFloat(cantidad) || 0,
        concepto: concepto.trim(),
        categoria,
        usuario: usuario.trim() || undefined,
        fecha,
        notas: notas.trim() || undefined,
        fuente: "manual",
      });
      setCantidad(""); setConcepto(""); setUsuario(""); setNotas("");
      onCambiar(false);
    } catch (e) {
      avisarError(e, "No se ha podido guardar el movimiento");
    }
  };

  return (
    <DialogoAdaptable abierto={abierto} onCambiar={onCambiar} titulo="Nuevo movimiento" ancho="sm"
      pie={
        <Button onClick={guardar} disabled={!concepto.trim() || !cantidad || crear.isPending}>
          <Plus /> {crear.isPending ? "Guardando..." : "Añadir movimiento"}
        </Button>
      }>
      <div className="space-y-3">
        <Segmentado opciones={TIPOS} valor={tipo} onCambiar={setTipo} completo className="[&>button]:min-h-9" />
        <Campo etiqueta="Concepto *" htmlFor="mov-concepto">
          <Input id="mov-concepto" autoFocus value={concepto} onChange={e => setConcepto(e.target.value)} placeholder="Ej: Compra de pintura" />
        </Campo>
        <FilaCampos>
          <Campo etiqueta="Importe (€) *" htmlFor="mov-cantidad">
            <Input id="mov-cantidad" type="number" inputMode="decimal" step="0.01" value={cantidad}
              onChange={e => setCantidad(e.target.value)} placeholder="0.00" />
          </Campo>
          <Campo etiqueta="Fecha" htmlFor="mov-fecha">
            <Input id="mov-fecha" type="date" value={fecha} onChange={e => setFecha(e.target.value)} />
          </Campo>
        </FilaCampos>
        <FilaCampos>
          <Campo etiqueta="Categoría">
            <Select value={categoria} onValueChange={setCategoria}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {CATEGORIAS.map(c => <SelectItem key={c} value={c}>{etiquetaCategoria(c)}</SelectItem>)}
              </SelectContent>
            </Select>
          </Campo>
          <Campo etiqueta="Usuario (opcional)" htmlFor="mov-usuario">
            <Input id="mov-usuario" value={usuario} onChange={e => setUsuario(e.target.value)} placeholder="Nombre" />
          </Campo>
        </FilaCampos>
        <Campo etiqueta="Notas" htmlFor="mov-notas">
          <Textarea id="mov-notas" value={notas} onChange={e => setNotas(e.target.value)} rows={2} className="resize-none" />
        </Campo>
      </div>
    </DialogoAdaptable>
  );
}
