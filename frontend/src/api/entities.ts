// Capa de datos con React Query sobre el cliente HTTP.
//
// Cada feature declara sus entidades una vez:
//
//   export const Lotteries = defineEntity<Lottery>("Loteria");
//
// y en los componentes:
//
//   const { data: loterias = [], isLoading } = Lotteries.useList({ sort: "-created_date" });
//   const crear = Lotteries.useCreate();
//   await crear.mutateAsync({ nombre: "Navidad" });
//
// Las listas se mantienen al día solas: se suscriben al stream SSE de su
// entidad y cualquier create/update/delete (propio o de otro usuario)
// invalida las consultas de esa entidad.

import { useEffect } from "react";
import {
  useMutation, useQuery, useQueryClient, type QueryClient,
} from "@tanstack/react-query";
import { api, type EntityChanges, type EntityBase, type EntityClient, type NewEntity } from "@/api/client";

export interface ListOptions<T> {
  /** Campo de orden; con `-` delante, descendente. */
  sort?: string;
  /** Filtro de igualdad por campos (query string). */
  filter?: Partial<Record<keyof T & string, string | number | boolean | null>>;
  limit?: number;
  /** false para no lanzar la consulta todavía (p. ej. falta un id). */
  enabled?: boolean;
  /** false para no escuchar el tiempo real. Por defecto true. */
  realtime?: boolean;
}

export const entityKeys = {
  all: (nombre: string) => ["entidad", nombre] as const,
  list: (nombre: string, opciones: object) => ["entidad", nombre, "lista", opciones] as const,
  one: (nombre: string, id: string) => ["entidad", nombre, "una", id] as const,
};

function invalidar(qc: QueryClient, nombre: string) {
  return qc.invalidateQueries({ queryKey: entityKeys.all(nombre) });
}

/** Invalida las consultas de `nombre` cuando llega un evento SSE suyo. */
export function useRealtime(nombres: string | string[], activo = true) {
  const qc = useQueryClient();
  const lista = Array.isArray(nombres) ? nombres : [nombres];
  const clave = lista.join(",");
  useEffect(() => {
    if (!activo) return;
    const bajas = lista.map(n => api.entities[n].subscribe(() => { void invalidar(qc, n); }));
    return () => bajas.forEach(baja => baja());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave, activo, qc]);
}

export interface Entity<T extends EntityBase> {
  nombre: string;
  client: EntityClient<T>;
  useList(opciones?: ListOptions<T>): ReturnType<typeof useQuery<T[]>>;
  useOne(id: string | null | undefined): ReturnType<typeof useQuery<T>>;
  useCreate(): ReturnType<typeof useMutation<T, Error, NewEntity<T>>>;
  useBulkCreate(): ReturnType<typeof useMutation<T[], Error, NewEntity<T>[]>>;
  useUpdate(): ReturnType<typeof useMutation<T, Error, { id: string; changes: EntityChanges<T> }>>;
  useDelete(): ReturnType<typeof useMutation<null, Error, string>>;
  useDeleteMany(): ReturnType<typeof useMutation<unknown, Error, string[]>>;
}

export function defineEntity<T extends EntityBase>(nombre: string): Entity<T> {
  const client = api.entities[nombre] as unknown as EntityClient<T>;

  function useMutacion<V, R>(fn: (v: V) => Promise<R>) {
    const qc = useQueryClient();
    return useMutation<R, Error, V>({
      mutationFn: fn,
      onSuccess: () => invalidar(qc, nombre),
    });
  }

  return {
    nombre,
    client,
    useList(opciones = {}) {
      const { sort, filter, limit, enabled = true, realtime = true } = opciones;
      useRealtime(nombre, enabled && realtime);
      return useQuery<T[]>({
        queryKey: entityKeys.list(nombre, { sort, filter, limit }),
        queryFn: () => (filter ? client.filter(filter, sort, limit) : client.list(sort, limit)),
        enabled,
      });
    },
    useOne(id) {
      useRealtime(nombre, !!id);
      return useQuery<T>({
        queryKey: entityKeys.one(nombre, id ?? ""),
        queryFn: () => client.get(id as string),
        enabled: !!id,
      });
    },
    useCreate: () => useMutacion((datos: NewEntity<T>) => client.create(datos)),
    useBulkCreate: () => useMutacion((datos: NewEntity<T>[]) => client.bulkCreate(datos)),
    useUpdate: () => useMutacion(({ id, changes }: { id: string; changes: EntityChanges<T> }) => client.update(id, changes)),
    useDelete: () => useMutacion((id: string) => client.delete(id)),
    useDeleteMany: () => useMutacion((ids: string[]) => client.deleteMany(ids)),
  };
}
