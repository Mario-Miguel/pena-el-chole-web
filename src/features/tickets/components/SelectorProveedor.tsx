import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SelectNativo } from "./SelectNativo";
import type { Proveedor } from "../tipos";

const NUEVO = "__nuevo__";

interface SelectorProveedorProps {
  id?: string;
  valor: string;
  proveedores: readonly Proveedor[];
  onCambiar: (nombre: string) => void;
  /** Da de alta el proveedor en el catálogo. */
  onCrear: (nombre: string) => void;
}

/** Elige un proveedor del catálogo o crea uno nuevo sin salir del formulario. */
export function SelectorProveedor({ id, valor, proveedores, onCambiar, onCrear }: SelectorProveedorProps) {
  const [creando, setCreando] = useState(false);
  const [nombre, setNombre] = useState("");

  const anadir = () => {
    const limpio = nombre.trim();
    if (!limpio) return;
    onCambiar(limpio);
    onCrear(limpio);
    setCreando(false);
    setNombre("");
  };

  if (creando) {
    return (
      <div className="flex gap-1.5">
        <Input id={id} className="h-10" placeholder="Nombre del proveedor" value={nombre} autoFocus
          onChange={e => setNombre(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); anadir(); } }} />
        <Button type="button" className="h-10" onClick={anadir}>Añadir</Button>
        <Button type="button" variant="outline" size="icon" className="h-10 w-10 shrink-0" aria-label="Cancelar"
          onClick={() => { setCreando(false); setNombre(""); onCambiar(""); }}>
          <X />
        </Button>
      </div>
    );
  }

  // Un ticket viejo puede tener un proveedor que ya no está en el catálogo
  const fueraDeCatalogo = valor && !proveedores.some(p => p.nombre === valor);
  return (
    <SelectNativo id={id} value={valor} onChange={e => {
      if (e.target.value === NUEVO) { setCreando(true); onCambiar(""); }
      else onCambiar(e.target.value);
    }}>
      <option value="">— Sin proveedor —</option>
      {fueraDeCatalogo && <option value={valor}>{valor}</option>}
      {proveedores.map(p => <option key={p.id} value={p.nombre}>{p.nombre}</option>)}
      <option value={NUEVO}>+ Nuevo proveedor…</option>
    </SelectNativo>
  );
}
