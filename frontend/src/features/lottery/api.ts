// Datos de la lotería: entidades con React Query + tiempo real.

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { defineEntity, entityKeys } from "@/api/entities";
import type { EntityChanges, NewEntity } from "@/api/client";
import type {
  TicketBookDelivery, Lottery, AppNotification, TicketBook,
} from "./types";
import { deliveryRecord } from "./logic";

export const Lotteries = defineEntity<Lottery>("Loteria");
export const TicketBooks = defineEntity<TicketBook>("TalonarioLoteria");
export const Deliveries = defineEntity<TicketBookDelivery>("EntregaTalonario");
const Notificaciones = defineEntity<AppNotification>("Notificacion");

/** Entidades de las que depende la página (para el aviso "en construcción"). */
export const LOTTERY_ENTITIES = ["Loteria", "TalonarioLoteria", "EntregaTalonario"];

/** Notificación general (tipo "otro"). Si falla no interrumpe nada. */
export function notify(titulo: string, mensaje: string): void {
  Notificaciones.client.create({ titulo, mensaje, tipo: "otro" }).catch(() => {});
}

export interface TicketBookChange {
  id: string;
  cambios: EntityChanges<TicketBook>;
}

/**
 * Varias actualizaciones de talonarios de una vez (renumerar, marcar todos
 * como entregados...). Se hacen en orden y se invalida la lista una sola vez.
 */
export function useUpdateTicketBooks() {
  const qc = useQueryClient();
  return useMutation<void, Error, TicketBookChange[]>({
    mutationFn: async lista => {
      for (const { id, cambios } of lista) await TicketBooks.client.update(id, cambios);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: entityKeys.all(TicketBooks.nombre) }),
  });
}

/**
 * Marca varios talonarios como entregados y apunta cada entrega en el
 * historial (EntregaTalonario), igual que al entregarlos de uno en uno.
 * Si falla el registro del historial no se deshace la entrega.
 */
export function useDeliverTicketBooks() {
  const qc = useQueryClient();
  return useMutation<void, Error, { talonarios: readonly TicketBook[]; loterias: readonly Lottery[] }>({
    mutationFn: async ({ talonarios, loterias }) => {
      for (const t of talonarios) {
        if (t.entregado) continue;
        await TicketBooks.client.update(t.id, { entregado: true });
        await Deliveries.client.create(deliveryRecord(t, loterias.find(l => l.id === t.loteria_id))).catch(() => {});
      }
    },
    onSettled: () => Promise.all([
      qc.invalidateQueries({ queryKey: entityKeys.all(TicketBooks.nombre) }),
      qc.invalidateQueries({ queryKey: entityKeys.all(Deliveries.nombre) }),
    ]),
  });
}

/** Borra una lotería y antes sus talonarios (como hacía la página antigua). */
export function useDeleteLottery() {
  const qc = useQueryClient();
  return useMutation<void, Error, { loteria: Lottery; talonarios: TicketBook[] }>({
    mutationFn: async ({ loteria, talonarios }) => {
      await Promise.all(talonarios.map(t => TicketBooks.client.delete(t.id)));
      await Lotteries.client.delete(loteria.id);
    },
    onSettled: () => Promise.all([
      qc.invalidateQueries({ queryKey: entityKeys.all(Lotteries.nombre) }),
      qc.invalidateQueries({ queryKey: entityKeys.all(TicketBooks.nombre) }),
    ]),
  });
}

/**
 * Crea varios talonarios uno a uno (bulk es solo para admin en el backend) e
 * invalida la lista una vez al terminar.
 */
export function useCreateTicketBooks() {
  const qc = useQueryClient();
  return useMutation<TicketBook[], Error, NewEntity<TicketBook>[]>({
    mutationFn: filas => Promise.all(filas.map(f => TicketBooks.client.create(f))),
    onSettled: () => qc.invalidateQueries({ queryKey: entityKeys.all(TicketBooks.nombre) }),
  });
}
