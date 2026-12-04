import { useRef, useState } from "react";
import { DialogoAdaptable } from "@/shared/ui";
import { ItemsCompra } from "../api";
import type { ItemCompraConTicket } from "../tipos";
import { FotosEditor } from "./FotosEditor";
import { avisarFallo } from "@/shared/lib/avisos";

/** Fotos de ticket de una compra: cada cambio se guarda al momento. */
export function CompraFotosDialogo({ compra, onCerrar }: { compra: ItemCompraConTicket; onCerrar: () => void }) {
  const [fotos, setFotos] = useState<string[]>(compra.fotos_ticket ?? []);
  // Lo último guardado, por si terminan dos subidas seguidas antes de repintar
  const ultimas = useRef(fotos);
  const actualizar = ItemsCompra.useActualizar();

  const guardar = (siguiente: string[]) => {
    ultimas.current = siguiente;
    setFotos(siguiente);
    actualizar.mutate({ id: compra.id, cambios: { fotos_ticket: siguiente } }, {
      onError: e => avisarFallo(e, "No se pudieron guardar las fotos"),
    });
  };

  return (
    <DialogoAdaptable abierto onCambiar={v => { if (!v) onCerrar(); }}
      titulo={compra.nombre || "Compra"} descripcion="Fotos de ticket de esta compra">
      <div className="space-y-3 pb-4">
        <FotosEditor fotos={fotos}
          onAnadir={urls => guardar([...ultimas.current, ...urls])}
          onQuitar={i => guardar(ultimas.current.filter((_, j) => j !== i))} />
        {fotos.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">Sin fotos. Añade una con los botones de arriba.</p>}
      </div>
    </DialogoAdaptable>
  );
}
