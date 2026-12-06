import { StatusBadge } from "@/shared/ui";
import type { LotteryStatus } from "../types";

/** Estado de la campaña: activa (verde) o cerrada (gris). */
export function LotteryStatusBadge({ estado }: { estado: LotteryStatus }) {
  return <StatusBadge tone={estado === "activa" ? "success" : "neutral"}>{estado}</StatusBadge>;
}

/** Estado de un talonario o de un titular. */
export function DeliveryBadge({ entregado, devuelto, pendientes }: { entregado?: boolean; devuelto?: boolean; pendientes: number }) {
  if (entregado) return <StatusBadge tone="success">✓ Entregado</StatusBadge>;
  if (devuelto && pendientes === 0) return <StatusBadge tone="info">Devuelto ✓</StatusBadge>;
  if (pendientes === 0) return <StatusBadge tone="info">Todo vendido</StatusBadge>;
  return <StatusBadge tone="warning">{pendientes} pend.</StatusBadge>;
}
