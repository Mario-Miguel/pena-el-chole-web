import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field, ResponsiveDialog } from "@/shared/ui";
import type { MemberRole, MemberCategory } from "../types";
import { ROLE_LABELS, ROLE_ORDER, categoryInfo } from "../logic";

interface NewMemberDialogProps {
  /** Categoría en la que se añade; `null` = cerrado. */
  categoria: MemberCategory | null;
  onCerrar: () => void;
  onAnadir: (datos: { nombre: string; cargo: MemberRole | null }) => Promise<void>;
}

/** Alta rápida de un integrante en una categoría (con cargo si es `cargos`). */
export function NewMemberDialog({ categoria, onCerrar, onAnadir }: NewMemberDialogProps) {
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
    <ResponsiveDialog
      open={!!categoria}
      onOpenChange={abierto => { if (!abierto) onCerrar(); }}
      title={`Añadir a ${categoryInfo(categoria)?.etiqueta ?? categoria ?? ""}`}
      width="sm"
      footer={<>
        <Button variant="outline" onClick={onCerrar}>Cancelar</Button>
        <Button onClick={() => void enviar()} disabled={!valido || guardando}>
          {guardando ? "Añadiendo…" : "Añadir"}
        </Button>
      </>}
    >
      <form onSubmit={enviar} className="space-y-4">
        <Field label="Nombre" htmlFor="nuevo-integrante-nombre">
          <Input id="nuevo-integrante-nombre" placeholder="Nombre del integrante" autoFocus
            value={nombre} onChange={e => setNombre(e.target.value)} />
        </Field>
        {conCargo && (
          <Field label="Cargo">
            <Select value={cargo} onValueChange={setCargo}>
              <SelectTrigger><SelectValue placeholder="Seleccionar cargo" /></SelectTrigger>
              <SelectContent>
                {ROLE_ORDER.map(c => <SelectItem key={c} value={c}>{ROLE_LABELS[c]}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
        )}
        <button type="submit" hidden />
      </form>
    </ResponsiveDialog>
  );
}
