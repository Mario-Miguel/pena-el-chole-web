import { useState } from "react";
import { Plus, Store, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Suppliers } from "../api";
import { SUPPLIER_CATEGORIES, categoryLabel } from "../logic";
import type { SupplierCategory, Supplier } from "../types";
import { ConfirmDialog, CollapsibleSection, Selector } from "@/shared/ui";
import { notifyFailure } from "@/shared/lib/toasts";

interface SuppliersSectionProps {
  proveedores: readonly Supplier[];
  /** Borrar es solo de admins en el backend. */
  puedeBorrar: boolean;
}

/** Catálogo de tiendas / proveedores: alta con categoría y borrado. */
export function SuppliersSection({ proveedores, puedeBorrar }: SuppliersSectionProps) {
  const [nombre, setNombre] = useState("");
  const [categoria, setCategoria] = useState<SupplierCategory>("otro");
  const [aBorrar, setABorrar] = useState<Supplier | null>(null);
  const crear = Suppliers.useCreate();
  const borrar = Suppliers.useDelete();

  const anadir = () => {
    const limpio = nombre.trim();
    if (!limpio) return;
    crear.mutate({ nombre: limpio, categoria }, {
      onSuccess: () => { setNombre(""); setCategoria("otro"); },
      onError: e => notifyFailure(e, "No se pudo crear el proveedor"),
    });
  };

  const confirmarBorrado = () => {
    if (!aBorrar) return;
    // 409 si el proveedor tiene deudas apuntadas
    borrar.mutate(aBorrar.id, { onError: e => notifyFailure(e, "No se pudo borrar el proveedor") });
    setABorrar(null);
  };

  return (
    <CollapsibleSection title={`Tiendas / Proveedores (${proveedores.length})`} icon={<Store className="h-4 w-4 text-brand" />}>
      <div className="space-y-3 p-4">
        <form className="grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-[1fr_10rem_auto]" onSubmit={e => { e.preventDefault(); anadir(); }}>
          <Input className="col-span-2 h-10 sm:col-span-1" placeholder="Nombre de la tienda o proveedor" aria-label="Nombre del proveedor"
            value={nombre} onChange={e => setNombre(e.target.value)} />
          <Selector aria-label="Categoría" value={categoria} onChange={e => setCategoria(e.target.value as SupplierCategory)}>
            {SUPPLIER_CATEGORIES.map(c => <option key={c.valor} value={c.valor}>{c.etiqueta}</option>)}
          </Selector>
          <Button type="submit" className="h-10" disabled={!nombre.trim() || crear.isPending}><Plus />Añadir</Button>
        </form>

        {proveedores.length === 0
          ? <p className="text-xs text-muted-foreground">Sin proveedores. Añade uno para usarlo en los tickets.</p>
          : (
            <ul className="divide-y divide-border rounded-xl border border-border">
              {proveedores.map(p => (
                <li key={p.id} className="flex min-h-12 items-center justify-between gap-2 px-3 py-1.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{p.nombre}</p>
                    {p.categoria && p.categoria !== "otro" && <p className="text-[11px] text-muted-foreground">{categoryLabel(p.categoria)}</p>}
                  </div>
                  {puedeBorrar && (
                    <Button variant="ghost" size="icon" className="shrink-0 text-muted-foreground hover:text-destructive"
                      onClick={() => setABorrar(p)} aria-label={`Borrar ${p.nombre}`}>
                      <Trash2 />
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
      </div>
      <ConfirmDialog open={!!aBorrar} message={`¿Borrar el proveedor "${aBorrar?.nombre ?? ""}"?`}
        onConfirm={confirmarBorrado} onCancel={() => setABorrar(null)} />
    </CollapsibleSection>
  );
}
