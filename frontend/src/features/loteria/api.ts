// Datos de la lotería: entidades con React Query + tiempo real.

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { definirEntidad, clavesEntidad } from "@/api/entidades";
import type { CambiosEntidad, NuevaEntidad } from "@/api/client";
import type {
  EntregaTalonario, Loteria, Notificacion, TalonarioLoteria,
} from "./tipos";
import { registroEntrega } from "./logica";

export const Loterias = definirEntidad<Loteria>("Loteria");
export const Talonarios = definirEntidad<TalonarioLoteria>("TalonarioLoteria");
export const Entregas = definirEntidad<EntregaTalonario>("EntregaTalonario");
const Notificaciones = definirEntidad<Notificacion>("Notificacion");

/** Entidades de las que depende la página (para el aviso "en construcción"). */
export const ENTIDADES_LOTERIA = ["Loteria", "TalonarioLoteria", "EntregaTalonario"];

/** Notificación general (tipo "otro"). Si falla no interrumpe nada. */
export function notificar(titulo: string, mensaje: string): void {
  Notificaciones.cliente.create({ titulo, mensaje, tipo: "otro" }).catch(() => {});
}

export interface CambioTalonario {
  id: string;
  cambios: CambiosEntidad<TalonarioLoteria>;
}

/**
 * Varias actualizaciones de talonarios de una vez (renumerar, marcar todos
 * como entregados...). Se hacen en orden y se invalida la lista una sola vez.
 */
export function useActualizarTalonarios() {
  const qc = useQueryClient();
  return useMutation<void, Error, CambioTalonario[]>({
    mutationFn: async lista => {
      for (const { id, cambios } of lista) await Talonarios.cliente.update(id, cambios);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: clavesEntidad.todas(Talonarios.nombre) }),
  });
}

/**
 * Marca varios talonarios como entregados y apunta cada entrega en el
 * historial (EntregaTalonario), igual que al entregarlos de uno en uno.
 * Si falla el registro del historial no se deshace la entrega.
 */
export function useEntregarTalonarios() {
  const qc = useQueryClient();
  return useMutation<void, Error, { talonarios: readonly TalonarioLoteria[]; loterias: readonly Loteria[] }>({
    mutationFn: async ({ talonarios, loterias }) => {
      for (const t of talonarios) {
        if (t.entregado) continue;
        await Talonarios.cliente.update(t.id, { entregado: true });
        await Entregas.cliente.create(registroEntrega(t, loterias.find(l => l.id === t.loteria_id))).catch(() => {});
      }
    },
    onSettled: () => Promise.all([
      qc.invalidateQueries({ queryKey: clavesEntidad.todas(Talonarios.nombre) }),
      qc.invalidateQueries({ queryKey: clavesEntidad.todas(Entregas.nombre) }),
    ]),
  });
}

/** Borra una lotería y antes sus talonarios (como hacía la página antigua). */
export function useBorrarLoteria() {
  const qc = useQueryClient();
  return useMutation<void, Error, { loteria: Loteria; talonarios: TalonarioLoteria[] }>({
    mutationFn: async ({ loteria, talonarios }) => {
      await Promise.all(talonarios.map(t => Talonarios.cliente.delete(t.id)));
      await Loterias.cliente.delete(loteria.id);
    },
    onSettled: () => Promise.all([
      qc.invalidateQueries({ queryKey: clavesEntidad.todas(Loterias.nombre) }),
      qc.invalidateQueries({ queryKey: clavesEntidad.todas(Talonarios.nombre) }),
    ]),
  });
}

/**
 * Crea varios talonarios uno a uno (bulk es solo para admin en el backend) e
 * invalida la lista una vez al terminar.
 */
export function useCrearTalonarios() {
  const qc = useQueryClient();
  return useMutation<TalonarioLoteria[], Error, NuevaEntidad<TalonarioLoteria>[]>({
    mutationFn: filas => Promise.all(filas.map(f => Talonarios.cliente.create(f))),
    onSettled: () => qc.invalidateQueries({ queryKey: clavesEntidad.todas(Talonarios.nombre) }),
  });
}
