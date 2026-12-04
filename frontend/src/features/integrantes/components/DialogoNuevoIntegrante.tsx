import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Campo, DialogoAdaptable } from "@/shared/ui";
import type { CargoIntegrante, CategoriaIntegrante } from "../tipos";
import { ETIQUETAS_CARGO, ORDEN_CARGOS, infoCategoria } from "../logica";

interface DialogoNuevoIntegranteProps {
  /** Categoría en la que se añade; `null` = cerrado. */
  categoria: CategoriaIntegrante | null;
  onCerrar: () => void;
  onAnadir: (datos: { nombre: string; cargo: CargoIntegrante | null }) => Promise<void>;
}

/** Alta rápida de un integrante en una categoría (con cargo si es `cargos`). */
export function DialogoNuevoIntegrante({ categoria, onCerrar, onAnadir }: DialogoNuevoIntegranteProps) {
  const [nombre, setNombre] = useState("");
  const [cargo, setCargo] = useState("");
  const [guardando, setGuardando] = useState(false);
  const conCargo = categoria === "cargos";
  const valido = !!nombre.trim() && (!conCargo || !!cargo);

  useEffect(() => {
    if (categoria) { setNombre(""); setCargo(""); }
  }, [categoria]);

  const enviar = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!valido || guardando) return;
    setGuardando(true);
    try {
      await onAnadir({ nombre: nombre.trim(), cargo: conCargo ? cargo : null });
    } finally {
      setGuardando(false);
    }
  };

  return (
    <DialogoAdaptable
      abierto={!!categoria}
      onCambiar={abierto => { if (!abierto) onCerrar(); }}
      titulo={`Añadir a ${infoCategoria(categoria)?.etiqueta ?? categoria ?? ""}`}
      ancho="sm"
      pie={<>
        <Button variant="outline" onClick={onCerrar}>Cancelar</Button>
        <Button onClick={() => void enviar()} disabled={!valido || guardando}>
          {guardando ? "Añadiendo…" : "Añadir"}
        </Button>
      </>}
    >
      <form onSubmit={enviar} className="space-y-4">
        <Campo etiqueta="Nombre" htmlFor="nuevo-integrante-nombre">
          <Input id="nuevo-integrante-nombre" placeholder="Nombre del integrante" autoFocus
            value={nombre} onChange={e => setNombre(e.target.value)} />
        </Campo>
        {conCargo && (
          <Campo etiqueta="Cargo">
            <Select value={cargo} onValueChange={setCargo}>
              <SelectTrigger><SelectValue placeholder="Seleccionar cargo" /></SelectTrigger>
              <SelectContent>
                {ORDEN_CARGOS.map(c => <SelectItem key={c} value={c}>{ETIQUETAS_CARGO[c]}</SelectItem>)}
              </SelectContent>
            </Select>
          </Campo>
        )}
        <button type="submit" hidden />
      </form>
    </DialogoAdaptable>
  );
}
