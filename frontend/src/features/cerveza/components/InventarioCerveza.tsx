import { useMemo, useState } from "react";
import { AlertTriangle, Package, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Campo, Cargando, DialogoAdaptable, DialogoConfirmar, ErrorCarga, EstadoVacio } from "@/shared/ui";
import { LotesCerveza, useActualizarMinimo, useLotes } from "../api";
import { calcularStockPorTipo } from "../logica";
import type { LoteCerveza, StockTipo } from "../tipos";
import { FilaLote } from "./FilaLote";
import { FormLote, type DatosLote } from "./FormLote";
import { TarjetaStock } from "./TarjetaStock";
import { avisarFallo } from "@/shared/lib/avisos";

interface InventarioCervezaProps {
  puedeGestionar: boolean;
  /** Consumo apuntado (sin archivar) por tipo. */
  consumoPorTipo: Record<string, number>;
}


/** Pestaña de inventario: stock por tipo, alertas y lotes comprados. */
export function InventarioCerveza({ puedeGestionar, consumoPorTipo }: InventarioCervezaProps) {
  const { data: lotes = [], isLoading, isError, error, refetch } = useLotes();
  const crear = LotesCerveza.useCrear();
  const actualizar = LotesCerveza.useActualizar();
  const borrar = LotesCerveza.useBorrar();
  const actualizarMinimo = useActualizarMinimo();

  const [form, setForm] = useState<{ lote: LoteCerveza | null } | null>(null);
  const [aBorrar, setABorrar] = useState<LoteCerveza | null>(null);
  const [minimo, setMinimo] = useState<{ tipo: string; valor: string } | null>(null);

  const stock = useMemo(() => calcularStockPorTipo(lotes, consumoPorTipo), [lotes, consumoPorTipo]);
  const bajos = stock.filter(s => s.bajo);

  const guardarLote = async (d: DatosLote) => {
    try {
      if (form?.lote) {
        await actualizar.mutateAsync({ id: form.lote.id, cambios: {
          tipo: d.tipo.trim(),
          cantidad: parseFloat(d.cantidad) || 0,
          coste: parseFloat(d.coste) || 0,
          consumido_ajuste: parseFloat(d.consumido_ajuste) || 0,
          notas: d.notas,
        } });
      } else {
        await crear.mutateAsync({
          tipo: d.tipo.trim(),
          cantidad: parseFloat(d.cantidad),
          coste: parseFloat(d.coste) || 0,
          fecha: d.fecha,
          notas: d.notas || "",
          stock_minimo: 0,
        });
      }
      setForm(null);
    } catch (e) { avisarFallo(e); }
  };

  const guardarMinimo = async () => {
    if (!minimo) return;
    try {
      await actualizarMinimo.mutateAsync({ lotes: lotes.filter(l => l.tipo === minimo.tipo), valor: parseFloat(minimo.valor) || 0 });
      setMinimo(null);
    } catch (e) { avisarFallo(e); }
  };

  const confirmarBorrado = async () => {
    if (!aBorrar) return;
    try { await borrar.mutateAsync(aBorrar.id); } catch (e) { avisarFallo(e); }
    setABorrar(null);
  };

  if (isLoading) return <Cargando />;
  if (isError) return <ErrorCarga error={error} onReintentar={() => void refetch()} />;

  return (
    <div className="space-y-4">
      {bajos.map(s => (
        <div key={`alerta_${s.tipo}`} className="flex items-center gap-3 rounded-2xl border border-aviso/30 bg-aviso/10 px-4 py-3">
          <AlertTriangle className="h-5 w-5 shrink-0 text-aviso" />
          <div className="text-aviso">
            <p className="text-sm font-bold">Stock bajo: {s.tipo}</p>
            <p className="text-xs">Quedan <b>{s.restante}</b> unidades (mínimo: {s.stock_minimo})</p>
          </div>
        </div>
      ))}

      {puedeGestionar && (
        <Button size="lg" className="w-full" onClick={() => setForm({ lote: null })}><Plus /> Añadir lote</Button>
      )}

      {stock.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Stock actual por tipo</h2>
          {stock.map(s => (
            <TarjetaStock key={s.tipo} stock={s} puedeGestionar={puedeGestionar}
              onEditarMinimo={(x: StockTipo) => setMinimo({ tipo: x.tipo, valor: x.stock_minimo.toString() })} />
          ))}
        </section>
      )}

      {lotes.length > 0 ? (
        <section className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Historial de lotes</h2>
          {lotes.map(l => (
            <FilaLote key={l.id} lote={l} puedeGestionar={puedeGestionar}
              onEditar={lote => setForm({ lote })} onBorrar={setABorrar} />
          ))}
        </section>
      ) : (
        <EstadoVacio icono={Package} titulo="No hay lotes registrados aún" />
      )}

      <FormLote abierto={form !== null} onCambiar={v => { if (!v) setForm(null); }}
        lote={form?.lote ?? null} tiposExistentes={stock.map(s => s.tipo)}
        guardando={crear.isPending || actualizar.isPending} onGuardar={guardarLote} />

      <DialogoAdaptable abierto={minimo !== null} onCambiar={v => { if (!v) setMinimo(null); }}
        titulo={`Alerta de stock: ${minimo?.tipo ?? ""}`} descripcion="Avisa cuando queden estas unidades o menos (0 = sin alerta)."
        ancho="sm"
        pie={<>
          <Button variant="outline" onClick={() => setMinimo(null)}>Cancelar</Button>
          <Button onClick={guardarMinimo} disabled={actualizarMinimo.isPending}>Guardar</Button>
        </>}>
        <Campo etiqueta="Mínimo (uds)" htmlFor="stock-minimo">
          <Input id="stock-minimo" type="number" inputMode="numeric" min={0} autoFocus value={minimo?.valor ?? ""}
            onChange={e => setMinimo(m => m && { ...m, valor: e.target.value })} />
        </Campo>
      </DialogoAdaptable>

      <DialogoConfirmar abierto={aBorrar !== null} mensaje="¿Eliminar este lote?"
        onConfirmar={confirmarBorrado} onCancelar={() => setABorrar(null)} />
    </div>
  );
}
