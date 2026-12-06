import { useMemo, useState } from "react";
import { AlertTriangle, Package, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, Loading, ResponsiveDialog, ConfirmDialog, LoadError, EmptyState } from "@/shared/ui";
import { BeerBatches, useUpdateMinimum, useBatches } from "../api";
import { calculateStockByType } from "../logic";
import type { BeerBatch, TypeStock } from "../types";
import { BatchRow } from "./BatchRow";
import { BatchForm, type BatchData } from "./BatchForm";
import { StockCard } from "./StockCard";
import { notifyFailure } from "@/shared/lib/toasts";

interface BeerInventoryProps {
  puedeGestionar: boolean;
  /** Consumo apuntado (sin archivar) por tipo. */
  consumoPorTipo: Record<string, number>;
}


/** Pestaña de inventario: stock por tipo, alertas y lotes comprados. */
export function BeerInventory({ puedeGestionar, consumoPorTipo }: BeerInventoryProps) {
  const { data: lotes = [], isLoading, isError, error, refetch } = useBatches();
  const crear = BeerBatches.useCreate();
  const actualizar = BeerBatches.useUpdate();
  const borrar = BeerBatches.useDelete();
  const actualizarMinimo = useUpdateMinimum();

  const [form, setForm] = useState<{ lote: BeerBatch | null } | null>(null);
  const [aBorrar, setABorrar] = useState<BeerBatch | null>(null);
  const [minimo, setMinimo] = useState<{ tipo: string; valor: string } | null>(null);

  const stock = useMemo(() => calculateStockByType(lotes, consumoPorTipo), [lotes, consumoPorTipo]);
  const bajos = stock.filter(s => s.bajo);

  const guardarLote = async (d: BatchData) => {
    try {
      if (form?.lote) {
        await actualizar.mutateAsync({ id: form.lote.id, changes: {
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
    } catch (e) { notifyFailure(e); }
  };

  const guardarMinimo = async () => {
    if (!minimo) return;
    try {
      await actualizarMinimo.mutateAsync({ lotes: lotes.filter(l => l.tipo === minimo.tipo), valor: parseFloat(minimo.valor) || 0 });
      setMinimo(null);
    } catch (e) { notifyFailure(e); }
  };

  const confirmarBorrado = async () => {
    if (!aBorrar) return;
    try { await borrar.mutateAsync(aBorrar.id); } catch (e) { notifyFailure(e); }
    setABorrar(null);
  };

  if (isLoading) return <Loading />;
  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;

  return (
    <div className="space-y-4">
      {bajos.map(s => (
        <div key={`alerta_${s.tipo}`} className="flex items-center gap-3 rounded-2xl border border-warning/30 bg-warning/10 px-4 py-3">
          <AlertTriangle className="h-5 w-5 shrink-0 text-warning" />
          <div className="text-warning">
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
            <StockCard key={s.tipo} stock={s} puedeGestionar={puedeGestionar}
              onEditarMinimo={(x: TypeStock) => setMinimo({ tipo: x.tipo, valor: x.stock_minimo.toString() })} />
          ))}
        </section>
      )}

      {lotes.length > 0 ? (
        <section className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Historial de lotes</h2>
          {lotes.map(l => (
            <BatchRow key={l.id} lote={l} puedeGestionar={puedeGestionar}
              onEditar={lote => setForm({ lote })} onBorrar={setABorrar} />
          ))}
        </section>
      ) : (
        <EmptyState icon={Package} title="No hay lotes registrados aún" />
      )}

      <BatchForm abierto={form !== null} onCambiar={v => { if (!v) setForm(null); }}
        lote={form?.lote ?? null} tiposExistentes={stock.map(s => s.tipo)}
        guardando={crear.isPending || actualizar.isPending} onGuardar={guardarLote} />

      <ResponsiveDialog open={minimo !== null} onOpenChange={v => { if (!v) setMinimo(null); }}
        title={`Alerta de stock: ${minimo?.tipo ?? ""}`} description="Avisa cuando queden estas unidades o menos (0 = sin alerta)."
        width="sm"
        footer={<>
          <Button variant="outline" onClick={() => setMinimo(null)}>Cancelar</Button>
          <Button onClick={guardarMinimo} disabled={actualizarMinimo.isPending}>Guardar</Button>
        </>}>
        <Field label="Mínimo (uds)" htmlFor="stock-minimo">
          <Input id="stock-minimo" type="number" inputMode="numeric" min={0} autoFocus value={minimo?.valor ?? ""}
            onChange={e => setMinimo(m => m && { ...m, valor: e.target.value })} />
        </Field>
      </ResponsiveDialog>

      <ConfirmDialog open={aBorrar !== null} message="¿Eliminar este lote?"
        onConfirm={confirmarBorrado} onCancel={() => setABorrar(null)} />
    </div>
  );
}
