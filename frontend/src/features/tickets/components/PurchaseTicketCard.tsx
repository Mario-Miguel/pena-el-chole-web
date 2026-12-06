import { ShoppingCart } from "lucide-react";
import { StatusBadge } from "@/shared/ui";
import { euros, formatDate } from "@/shared/lib/format";
import { purchaseAmount } from "../logic";
import type { PurchaseItemWithTicket } from "../types";

/** Compra de la lista que tiene fotos de ticket. */
export function PurchaseTicketCard({ compra, onAbrir }: { compra: PurchaseItemWithTicket; onAbrir: () => void }) {
  const fotos = compra.fotos_ticket ?? [];
  const total = purchaseAmount(compra);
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
          {total > 0 && <span className="shrink-0 text-sm font-bold tabular-nums text-brand">{euros(total)}</span>}
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <StatusBadge tone="success">Compra</StatusBadge>
          {compra.tienda_sugerida && <span className="truncate">· {compra.tienda_sugerida}</span>}
          {compra.fecha_comprado && <span>· {formatDate(compra.fecha_comprado, "d MMM yy")}</span>}
        </span>
        <span className="block text-[11px] text-muted-foreground">{fotos.length} foto{fotos.length !== 1 ? "s" : ""}</span>
      </span>
    </button>
  );
}
