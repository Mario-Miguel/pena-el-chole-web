import { useMemo, useState } from "react";
import { FilterX, Plus, Scale, Trash2, TrendingDown, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Cargando, DialogoConfirmar, ErrorCarga, Estadistica, EstadoVacio, Insignia, RejillaEstadisticas, type Tono } from "@/shared/ui";
import { cn } from "@/lib/utils";
import { euros, eurosConSigno } from "@/shared/lib/formato";
import { usePermisos } from "@/shared/lib/permisos";
import { MovimientosCaja } from "../../api";
import { CATEGORIAS_CAJA, filtrarMovimientosCaja, resumenCaja, toNum } from "../../logica";
import { NuevoMovimientoCajaDialog } from "./NuevoMovimientoCajaDialog";
import { avisarError } from "@/shared/lib/avisos";

const TONO_CATEGORIA: Record<string, Tono> = {
  cuota: "info", compra: "peligro", donacion: "exito", subvencion: "exito",
  evento: "marca", deuda: "aviso", otros: "neutro",
};
const TODAS = "todas";

/** Pestaña Libro de caja: movimientos manuales con signo, filtros por mes y categoría. */
export default function LibroCajaContent() {
  const { tieneCargo } = usePermisos();
  const puedeEditar = tieneCargo(["presidente", "vicepresidente", "tesorero"]);
  const { data: movimientos = [], isLoading, isError, error, refetch } = MovimientosCaja.useLista({ sort: "-fecha" });
  const borrar = MovimientosCaja.useBorrar();

  const [mes, setMes] = useState("");
  const [categoria, setCategoria] = useState(TODAS);
  const [nuevo, setNuevo] = useState(false);
  const [aBorrar, setABorrar] = useState<string | null>(null);

  const filtrados = useMemo(
    () => filtrarMovimientosCaja(movimientos, mes, categoria === TODAS ? "" : categoria),
    [movimientos, mes, categoria],
  );
  const { saldo, ingresos, gastos } = resumenCaja(filtrados);

  const confirmarBorrar = async () => {
    const id = aBorrar;
    setABorrar(null);
    if (!id) return;
    try {
      await borrar.mutateAsync(id);
    } catch (e) {
      avisarError(e, "No se ha podido eliminar");
    }
  };

  if (isLoading) return <Cargando />;
  if (isError) return <ErrorCarga error={error} onReintentar={() => void refetch()} />;

  return (
    <div className="space-y-4">
      <RejillaEstadisticas className="grid-cols-2 lg:grid-cols-3">
        <Estadistica etiqueta="Ingresos" valor={`+${euros(ingresos)}`} tono="exito" icono={TrendingUp} />
        <Estadistica etiqueta="Gastos" valor={`-${euros(gastos)}`} tono="peligro" icono={TrendingDown} />
        <Estadistica etiqueta="Saldo" valor={euros(saldo)} tono={saldo >= 0 ? "info" : "aviso"} icono={Scale}
          className="col-span-2 lg:col-span-1" />
      </RejillaEstadisticas>

      <div className="flex flex-wrap gap-2">
        <Input type="month" value={mes} onChange={e => setMes(e.target.value)} aria-label="Mes" className="min-w-0 flex-1 basis-36" />
        <Select value={categoria} onValueChange={setCategoria}>
          <SelectTrigger className="min-w-0 flex-1 basis-36" aria-label="Categoría"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={TODAS}>Todas</SelectItem>
            {Object.entries(CATEGORIAS_CAJA).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
        {(mes || categoria !== TODAS) && (
          <Button variant="outline" size="icon" onClick={() => { setMes(""); setCategoria(TODAS); }} aria-label="Quitar filtros">
            <FilterX />
          </Button>
        )}
        {puedeEditar && (
          <Button onClick={() => setNuevo(true)} className="w-full sm:w-auto">
            <Plus /> Añadir
          </Button>
        )}
      </div>

      {filtrados.length === 0 ? (
        <EstadoVacio titulo="Sin movimientos registrados" />
      ) : (
        <div className="space-y-2">
          {filtrados.map(m => {
            const cantidad = toNum(m.cantidad);
            const ingreso = cantidad >= 0;
            const Icono = ingreso ? TrendingUp : TrendingDown;
            return (
              <div key={m.id} className="flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-3 shadow-sm sm:px-4">
                <div className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                  ingreso ? "bg-exito/10 text-exito" : "bg-destructive/10 text-destructive")}>
                  <Icono className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{m.concepto}</p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-muted-foreground">{m.fecha}</span>
                    <Insignia tono={TONO_CATEGORIA[m.categoria ?? ""] ?? "neutro"}>
                      {CATEGORIAS_CAJA[m.categoria as keyof typeof CATEGORIAS_CAJA] ?? m.categoria}
                    </Insignia>
                  </div>
                </div>
                <span className={cn("shrink-0 text-sm font-bold tabular-nums sm:text-base", ingreso ? "text-exito" : "text-destructive")}>
                  {eurosConSigno(cantidad)}
                </span>
                {puedeEditar && (
                  <button type="button" onClick={() => setABorrar(m.id)} aria-label="Eliminar movimiento"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {puedeEditar && <NuevoMovimientoCajaDialog abierto={nuevo} onCambiar={setNuevo} />}
      <DialogoConfirmar abierto={!!aBorrar} mensaje="¿Eliminar este movimiento?" textoConfirmar="Eliminar"
        onConfirmar={confirmarBorrar} onCancelar={() => setABorrar(null)} />
    </div>
  );
}
