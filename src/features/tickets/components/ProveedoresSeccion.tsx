import { useState } from "react";
import { Plus, Store, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Proveedores } from "../api";
import { CATEGORIAS_PROVEEDOR, etiquetaCategoria } from "../logica";
import type { CategoriaProveedor, Proveedor } from "../tipos";
import { SelectNativo } from "./SelectNativo";
import { DialogoConfirmar, SeccionPlegable } from "@/shared/ui";
import { avisarFallo } from "@/shared/lib/avisos";

interface ProveedoresSeccionProps {
  proveedores: readonly Proveedor[];
  /** Borrar es solo de admins en el backend. */
  puedeBorrar: boolean;
}

/** Catálogo de tiendas / proveedores: alta con categoría y borrado. */
export function ProveedoresSeccion({ proveedores, puedeBorrar }: ProveedoresSeccionProps) {
  const [nombre, setNombre] = useState("");
  const [categoria, setCategoria] = useState<CategoriaProveedor>("otro");
  const [aBorrar, setABorrar] = useState<Proveedor | null>(null);
  const crear = Proveedores.useCrear();
  const borrar = Proveedores.useBorrar();

  const anadir = () => {
    const limpio = nombre.trim();
    if (!limpio) return;
    crear.mutate({ nombre: limpio, categoria }, {
      onSuccess: () => { setNombre(""); setCategoria("otro"); },
      onError: e => avisarFallo(e, "No se pudo crear el proveedor"),
    });
  };

  const confirmarBorrado = () => {
    if (!aBorrar) return;
    // 409 si el proveedor tiene deudas apuntadas
    borrar.mutate(aBorrar.id, { onError: e => avisarFallo(e, "No se pudo borrar el proveedor") });
    setABorrar(null);
  };

  return (
    <SeccionPlegable titulo={`Tiendas / Proveedores (${proveedores.length})`} icono={<Store className="h-4 w-4 text-marca" />}>
      <div className="space-y-3 p-4">
        <form className="grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-[1fr_10rem_auto]" onSubmit={e => { e.preventDefault(); anadir(); }}>
          <Input className="col-span-2 h-10 sm:col-span-1" placeholder="Nombre de la tienda o proveedor" aria-label="Nombre del proveedor"
            value={nombre} onChange={e => setNombre(e.target.value)} />
          <SelectNativo aria-label="Categoría" value={categoria} onChange={e => setCategoria(e.target.value as CategoriaProveedor)}>
            {CATEGORIAS_PROVEEDOR.map(c => <option key={c.valor} value={c.valor}>{c.etiqueta}</option>)}
          </SelectNativo>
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
                    {p.categoria && p.categoria !== "otro" && <p className="text-[11px] text-muted-foreground">{etiquetaCategoria(p.categoria)}</p>}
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
      <DialogoConfirmar abierto={!!aBorrar} mensaje={`¿Borrar el proveedor "${aBorrar?.nombre ?? ""}"?`}
        onConfirmar={confirmarBorrado} onCancelar={() => setABorrar(null)} />
    </SeccionPlegable>
  );
}
