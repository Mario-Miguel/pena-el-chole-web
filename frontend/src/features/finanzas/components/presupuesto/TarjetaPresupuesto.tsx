import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { ChevronDown, ChevronUp, Download, Plus, Trash2, TrendingDown, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Estadistica, RejillaEstadisticas } from "@/shared/ui";
import { euros } from "@/shared/lib/formato";
import { Presupuestos } from "../../api";
import { csvPresupuesto, esDelPanelCargos, totalesLineas } from "../../logica";
import type { IngresoPresupuesto, PartidaPresupuesto, Presupuesto } from "../../tipos";
import { LineaPresupuesto } from "./LineaPresupuesto";
import { avisarError } from "@/shared/lib/avisos";

interface TarjetaPresupuestoProps {
  presupuesto: Presupuesto;
  puedeEditar: boolean;
  onBorrar: (presupuesto: Presupuesto) => void;
}

function descargar(nombre: string, contenido: string) {
  const url = URL.createObjectURL(new Blob([contenido], { type: "text/csv;charset=utf-8;" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}

/** Presupuesto de un año, plegable, con sus ingresos y partidas editables. */
export function TarjetaPresupuesto({ presupuesto: ppto, puedeEditar, onBorrar }: TarjetaPresupuestoProps) {
  const [abierta, setAbierta] = useState(false);
  const [partidas, setPartidas] = useState<PartidaPresupuesto[]>(() => (ppto.partidas || []).filter(p => !esDelPanelCargos(p)));
  const [ingresos, setIngresos] = useState<IngresoPresupuesto[]>(() => ppto.ingresos || []);
  const actualizar = Presupuestos.useActualizar();
  const t = totalesLineas(partidas, ingresos);

  const cambiar = <L extends object>(fijar: (f: (prev: L[]) => L[]) => void) =>
    (i: number, campo: string, valor: string | number) => fijar(prev => prev.map((l, idx) => (idx === i ? { ...l, [campo]: valor } : l)));
  const quitar = <L,>(fijar: (f: (prev: L[]) => L[]) => void) =>
    (i: number) => fijar(prev => prev.filter((_, idx) => idx !== i));

  const guardar = async () => {
    try {
      // Se leen del servidor justo antes de guardar por si alguien las ha
      // cambiado desde el Panel de cargos
      const actual = await Presupuestos.cliente.get(ppto.id);
      const delPanel = (actual?.partidas || []).filter(esDelPanelCargos);
      await actualizar.mutateAsync({ id: ppto.id, cambios: { partidas: [...partidas, ...delPanel], ingresos } });
      toast.success("Presupuesto guardado");
    } catch (e) {
      avisarError(e, "No se ha podido guardar");
    }
  };

  const bloque = (titulo: ReactNode, resumen: ReactNode, contenido: ReactNode, vacio: string, hay: boolean, anadir: ReactNode) => (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-1">
        <p className="flex items-center gap-1.5 text-sm font-bold text-foreground">{titulo}</p>
        <span className="text-xs text-muted-foreground">{resumen}</span>
      </div>
      <div className="space-y-2">
        {contenido}
        {!hay && <p className="py-2 text-xs text-muted-foreground">{vacio}</p>}
      </div>
      {puedeEditar && anadir}
    </div>
  );

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="flex items-center justify-between gap-2 px-4 py-3">
        <button type="button" onClick={() => setAbierta(v => !v)} aria-expanded={abierta}
          className="flex min-h-10 min-w-0 flex-1 items-center justify-between gap-2 text-left">
          <div className="min-w-0">
            <p className="truncate text-lg font-bold text-marca">{ppto.titulo || `Presupuesto ${ppto.anio}`}</p>
            <p className="text-xs text-muted-foreground">{ppto.anio} · {partidas.length} partidas · {ingresos.length} ingresos</p>
          </div>
          {abierta ? <ChevronUp className="h-5 w-5 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-5 w-5 shrink-0 text-muted-foreground" />}
        </button>
        {puedeEditar && (
          <button type="button" onClick={() => onBorrar(ppto)} aria-label="Eliminar presupuesto"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive">
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {abierta && (
        <div className="space-y-6 border-t border-border px-4 py-4">
          <RejillaEstadisticas className="grid-cols-2 lg:grid-cols-3">
            <Estadistica etiqueta="Gasto est." valor={euros(t.gastoPrevisto)} tono="aviso" />
            <Estadistica etiqueta="Gasto real" valor={euros(t.gastoReal)} tono="peligro" />
            <Estadistica etiqueta="Balance" valor={euros(t.balanceReal)} tono={t.balanceReal >= 0 ? "exito" : "peligro"}
              className="col-span-2 lg:col-span-1" />
          </RejillaEstadisticas>

          {bloque(
            <><TrendingUp className="h-4 w-4 text-exito" /> Ingresos</>,
            <>Est: <b className="text-exito">{euros(t.ingresoPrevisto)}</b> · Real: <b className="text-exito">{euros(t.ingresoReal)}</b></>,
            ingresos.map((l, i) => (
              <LineaPresupuesto key={i} linea={l} indice={i} conCategoria={false} deshabilitada={!puedeEditar}
                onCambiar={cambiar(setIngresos)} onQuitar={quitar(setIngresos)} />
            )),
            "Sin ingresos añadidos", ingresos.length > 0,
            <Button variant="outline" size="sm" className="mt-2"
              onClick={() => setIngresos(prev => [...prev, { concepto: "", importe_estimado: 0, importe_real: 0 }])}>
              <Plus /> Añadir ingreso
            </Button>,
          )}

          {bloque(
            <><TrendingDown className="h-4 w-4 text-destructive" /> Gastos</>,
            <>Est: <b className="text-aviso">{euros(t.gastoPrevisto)}</b> · Real: <b className="text-destructive">{euros(t.gastoReal)}</b></>,
            partidas.map((l, i) => (
              <LineaPresupuesto key={i} linea={l} indice={i} conCategoria deshabilitada={!puedeEditar}
                onCambiar={cambiar(setPartidas)} onQuitar={quitar(setPartidas)} />
            )),
            "Sin partidas añadidas", partidas.length > 0,
            <Button variant="outline" size="sm" className="mt-2"
              onClick={() => setPartidas(prev => [...prev, { concepto: "", categoria: "", importe_estimado: 0, importe_real: 0 }])}>
              <Plus /> Añadir partida
            </Button>,
          )}

          <div className="flex flex-wrap items-center gap-2 [&>*]:flex-1 sm:[&>*]:flex-none">
            <Button variant="outline" onClick={() => descargar(`presupuesto_${ppto.anio}.csv`, csvPresupuesto(partidas, ingresos))}>
              <Download /> Exportar CSV
            </Button>
            {puedeEditar && (
              <Button onClick={guardar} disabled={actualizar.isPending}>
                {actualizar.isPending ? "Guardando..." : "Guardar cambios"}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
