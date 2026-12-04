import { Insignia } from "@/shared/ui";
import type { EstadoLoteria } from "../tipos";

/** Estado de la campaña: activa (verde) o cerrada (gris). */
export function InsigniaEstadoLoteria({ estado }: { estado: EstadoLoteria }) {
  return <Insignia tono={estado === "activa" ? "exito" : "neutro"}>{estado}</Insignia>;
}

/** Estado de un talonario o de un titular. */
export function InsigniaEntrega({ entregado, devuelto, pendientes }: { entregado?: boolean; devuelto?: boolean; pendientes: number }) {
  if (entregado) return <Insignia tono="exito">✓ Entregado</Insignia>;
  if (devuelto && pendientes === 0) return <Insignia tono="info">Devuelto ✓</Insignia>;
  if (pendientes === 0) return <Insignia tono="info">Todo vendido</Insignia>;
  return <Insignia tono="aviso">{pendientes} pend.</Insignia>;
}
