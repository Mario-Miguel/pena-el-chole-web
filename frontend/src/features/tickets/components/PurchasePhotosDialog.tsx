import { useRef, useState } from "react";
import { ResponsiveDialog } from "@/shared/ui";
import { PurchaseItems } from "../api";
import type { PurchaseItemWithTicket } from "../types";
import { PhotosEditor } from "./PhotosEditor";
import { notifyFailure } from "@/shared/lib/toasts";

/** Fotos de ticket de una compra: cada cambio se guarda al momento. */
export function PurchasePhotosDialog({ compra, onCerrar }: { compra: PurchaseItemWithTicket; onCerrar: () => void }) {
  const [fotos, setFotos] = useState<string[]>(compra.fotos_ticket ?? []);
  // Lo último guardado, por si terminan dos subidas seguidas antes de repintar
  const ultimas = useRef(fotos);
  const actualizar = PurchaseItems.useUpdate();

  const guardar = (siguiente: string[]) => {
    ultimas.current = siguiente;
    setFotos(siguiente);
    actualizar.mutate({ id: compra.id, changes: { fotos_ticket: siguiente } }, {
      onError: e => notifyFailure(e, "No se pudieron guardar las fotos"),
    });
  };

  return (
    <ResponsiveDialog open onOpenChange={v => { if (!v) onCerrar(); }}
      title={compra.nombre || "Compra"} description="Fotos de ticket de esta compra">
      <div className="space-y-3 pb-4">
        <PhotosEditor fotos={fotos}
          onAnadir={urls => guardar([...ultimas.current, ...urls])}
          onQuitar={i => guardar(ultimas.current.filter((_, j) => j !== i))} />
        {fotos.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">Sin fotos. Añade una con los botones de arriba.</p>}
      </div>
    </ResponsiveDialog>
  );
}
