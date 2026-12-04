import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Campo, DialogoAdaptable } from "@/shared/ui";
import type { Integrante } from "../tipos";

interface DialogoFechaNacimientoProps {
  /** Integrante a editar; `null` = cerrado. */
  integrante: Integrante | null;
  guardando: boolean;
  onCerrar: () => void;
  /** `""` borra la fecha. */
  onGuardar: (fecha: string) => Promise<void>;
}

export function DialogoFechaNacimiento({ integrante, guardando, onCerrar, onGuardar }: DialogoFechaNacimientoProps) {
  const [fecha, setFecha] = useState("");
  useEffect(() => { if (integrante) setFecha(integrante.fecha_nacimiento ?? ""); }, [integrante]);

  const enviar = (e?: FormEvent) => {
    e?.preventDefault();
    if (!guardando) void onGuardar(fecha);
  };

  return (
    <DialogoAdaptable
      abierto={!!integrante}
      onCambiar={abierto => { if (!abierto) onCerrar(); }}
      titulo="Fecha de nacimiento"
      descripcion={integrante?.nombre}
      ancho="sm"
      pie={<>
        <Button variant="outline" onClick={onCerrar}>Cancelar</Button>
        <Button onClick={() => enviar()} disabled={guardando}>{guardando ? "Guardando…" : "Guardar"}</Button>
      </>}
    >
      <form onSubmit={enviar}>
        <Campo etiqueta="Fecha" htmlFor="fecha-nacimiento" ayuda="Déjala vacía para quitarla.">
          <Input id="fecha-nacimiento" type="date" value={fecha} onChange={e => setFecha(e.target.value)} autoFocus />
        </Campo>
        <button type="submit" hidden />
      </form>
    </DialogoAdaptable>
  );
}
