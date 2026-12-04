import { ShoppingCart } from "lucide-react";
import { Insignia } from "@/shared/ui";
import { euros, fecha } from "@/shared/lib/formato";
import { importeCompra } from "../logica";
import type { ItemCompraConTicket } from "../tipos";

/** Compra de la lista que tiene fotos de ticket. */
export function CompraTicketTarjeta({ compra, onAbrir }: { compra: ItemCompraConTicket; onAbrir: () => void }) {
  const fotos = compra.fotos_ticket ?? [];
  const total = importeCompra(compra);
  return (
    <button type="button" onClick={onAbrir} className="flex w-full gap-3 px-3 py-3 text-left active:bg-muted sm:px-4">
      <span className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
        {fotos[0]
          ? <img src={fotos[0]} alt="" className="h-full w-full object-cover" />
          : <span className="flex h-full w-full items-center justify-center"><ShoppingCart className="h-6 w-6 text-muted-foreground/50" /></span>}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-2">
          <span className="truncate text-sm font-semibold text-foreground">{compra.nombre}</span>
          {total > 0 && <span className="shrink-0 text-sm font-bold tabular-nums text-marca">{euros(total)}</span>}
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <Insignia tono="exito">Compra</Insignia>
          {compra.tienda_sugerida && <span className="truncate">· {compra.tienda_sugerida}</span>}
          {compra.fecha_comprado && <span>· {fecha(compra.fecha_comprado, "d MMM yy")}</span>}
        </span>
        <span className="block text-[11px] text-muted-foreground">{fotos.length} foto{fotos.length !== 1 ? "s" : ""}</span>
      </span>
    </button>
  );
}
