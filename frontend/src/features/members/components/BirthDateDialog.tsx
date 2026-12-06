import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, ResponsiveDialog } from "@/shared/ui";
import type { Member } from "../types";

interface BirthDateDialogProps {
  /** Integrante a editar; `null` = cerrado. */
  integrante: Member | null;
  guardando: boolean;
  onCerrar: () => void;
  /** `""` borra la fecha. */
  onGuardar: (fecha: string) => Promise<void>;
}

export function BirthDateDialog({ integrante, guardando, onCerrar, onGuardar }: BirthDateDialogProps) {
  const [fecha, setFecha] = useState("");
  useEffect(() => { if (integrante) setFecha(integrante.fecha_nacimiento ?? ""); }, [integrante]);

  const enviar = (e?: FormEvent) => {
    e?.preventDefault();
    if (!guardando) void onGuardar(fecha);
  };

  return (
    <ResponsiveDialog
      open={!!integrante}
      onOpenChange={abierto => { if (!abierto) onCerrar(); }}
      title="Fecha de nacimiento"
      description={integrante?.nombre}
      width="sm"
      footer={<>
        <Button variant="outline" onClick={onCerrar}>Cancelar</Button>
        <Button onClick={() => enviar()} disabled={guardando}>{guardando ? "Guardando…" : "Guardar"}</Button>
      </>}
    >
      <form onSubmit={enviar}>
        <Field label="Fecha" htmlFor="fecha-nacimiento" help="Déjala vacía para quitarla.">
          <Input id="fecha-nacimiento" type="date" value={fecha} onChange={e => setFecha(e.target.value)} autoFocus />
        </Field>
        <button type="submit" hidden />
      </form>
    </ResponsiveDialog>
  );
}
