import { useState } from "react";
import { Folder, FolderOpen, FolderPlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DialogoAdaptable } from "@/shared/ui";
import { cn } from "@/lib/utils";

interface CarpetasBarraProps {
  carpetas: readonly string[];
  activa: string | null;
  cuenta: ReadonlyMap<string, number>;
  onElegir: (carpeta: string | null) => void;
  onCrear: (nombre: string) => boolean;
  onBorrar: (nombre: string) => void;
}

const CHIP = "flex h-9 items-center gap-1 rounded-xl border text-xs font-medium transition-colors";
const chip = (activa: boolean) => cn(CHIP, activa ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground");

/** Carpetas para agrupar tickets (por año, evento...). */
export function CarpetasBarra({ carpetas, activa, cuenta, onElegir, onCrear, onBorrar }: CarpetasBarraProps) {
  const [creando, setCreando] = useState(false);
  const [nombre, setNombre] = useState("");

  const crear = () => {
    if (onCrear(nombre)) { setNombre(""); setCreando(false); }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <FolderOpen className="h-3.5 w-3.5" />Carpetas
        </span>
        <Button variant="ghost" size="sm" className="h-9 text-marca" onClick={() => setCreando(true)}><FolderPlus />Nueva</Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => onElegir(null)} className={cn(chip(activa === null), "px-3")}>
          <Folder className="h-3.5 w-3.5" />Todas
        </button>
        {carpetas.map(c => (
          <div key={c} className={chip(activa === c)}>
            <button type="button" onClick={() => onElegir(activa === c ? null : c)} className="flex h-full items-center gap-1 pl-3">
              <Folder className="h-3.5 w-3.5" />{c}
              <span className={cn("ml-1 rounded-full px-1.5 text-[10px]", activa === c ? "bg-primary-foreground/20" : "bg-muted")}>{cuenta.get(c) ?? 0}</span>
            </button>
            <button type="button" onClick={() => onBorrar(c)} aria-label={`Quitar carpeta ${c}`}
              className="flex h-full w-8 items-center justify-center opacity-60 hover:opacity-100">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
        {carpetas.length === 0 && <p className="self-center text-xs text-muted-foreground">Sin carpetas. Crea una para organizar por año.</p>}
      </div>

      <DialogoAdaptable abierto={creando} onCambiar={setCreando} titulo="Nueva carpeta" ancho="sm"
        descripcion="Las carpetas se guardan en este dispositivo."
        pie={<Button className="h-11" onClick={crear} disabled={!nombre.trim()}>Crear</Button>}>
        <form className="pb-2" onSubmit={e => { e.preventDefault(); crear(); }}>
          <Input className="h-10" autoFocus placeholder="Ej: 2025, Verano 2024…" aria-label="Nombre de la carpeta"
            value={nombre} onChange={e => setNombre(e.target.value)} />
        </form>
      </DialogoAdaptable>
    </div>
  );
}
