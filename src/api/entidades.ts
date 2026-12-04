// Capa de datos con React Query sobre el cliente HTTP.
//
// Cada feature declara sus entidades una vez:
//
//   export const Loterias = definirEntidad<Loteria>("Loteria");
//
// y en los componentes:
//
//   const { data: loterias = [], isLoading } = Loterias.useLista({ sort: "-created_date" });
//   const crear = Loterias.useCrear();
//   await crear.mutateAsync({ nombre: "Navidad" });
//
// Las listas se mantienen al día solas: se suscriben al stream SSE de su
// entidad y cualquier create/update/delete (propio o de otro usuario)
// invalida las consultas de esa entidad.

import { useEffect } from "react";
import {
  useMutation, useQuery, useQueryClient, type QueryClient,
} from "@tanstack/react-query";
import { api, type CambiosEntidad, type EntidadBase, type EntityClient, type NuevaEntidad } from "@/api/client";

export interface OpcionesLista<T> {
  /** Campo de orden; con `-` delante, descendente. */
  sort?: string;
  /** Filtro de igualdad por campos (query string). */
  filtro?: Partial<Record<keyof T & string, string | number | boolean | null>>;
  limit?: number;
  /** false para no lanzar la consulta todavía (p. ej. falta un id). */
  enabled?: boolean;
  /** false para no escuchar el tiempo real. Por defecto true. */
  tiempoReal?: boolean;
}

export const clavesEntidad = {
  todas: (nombre: string) => ["entidad", nombre] as const,
  lista: (nombre: string, opciones: object) => ["entidad", nombre, "lista", opciones] as const,
  una: (nombre: string, id: string) => ["entidad", nombre, "una", id] as const,
};

function invalidar(qc: QueryClient, nombre: string) {
  return qc.invalidateQueries({ queryKey: clavesEntidad.todas(nombre) });
}

/** Invalida las consultas de `nombre` cuando llega un evento SSE suyo. */
export function useTiempoReal(nombres: string | string[], activo = true) {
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

export interface Entidad<T extends EntidadBase> {
  nombre: string;
  cliente: EntityClient<T>;
  useLista(opciones?: OpcionesLista<T>): ReturnType<typeof useQuery<T[]>>;
  useUna(id: string | null | undefined): ReturnType<typeof useQuery<T>>;
  useCrear(): ReturnType<typeof useMutation<T, Error, NuevaEntidad<T>>>;
  useCrearVarias(): ReturnType<typeof useMutation<T[], Error, NuevaEntidad<T>[]>>;
  useActualizar(): ReturnType<typeof useMutation<T, Error, { id: string; cambios: CambiosEntidad<T> }>>;
  useBorrar(): ReturnType<typeof useMutation<null, Error, string>>;
  useBorrarVarias(): ReturnType<typeof useMutation<unknown, Error, string[]>>;
}

export function definirEntidad<T extends EntidadBase>(nombre: string): Entidad<T> {
  const cliente = api.entities[nombre] as unknown as EntityClient<T>;

  function useMutacion<V, R>(fn: (v: V) => Promise<R>) {
    const qc = useQueryClient();
    return useMutation<R, Error, V>({
      mutationFn: fn,
      onSuccess: () => invalidar(qc, nombre),
    });
  }

  return {
    nombre,
    cliente,
    useLista(opciones = {}) {
      const { sort, filtro, limit, enabled = true, tiempoReal = true } = opciones;
      useTiempoReal(nombre, enabled && tiempoReal);
      return useQuery<T[]>({
        queryKey: clavesEntidad.lista(nombre, { sort, filtro, limit }),
        queryFn: () => (filtro ? cliente.filter(filtro, sort, limit) : cliente.list(sort, limit)),
        enabled,
      });
    },
    useUna(id) {
      useTiempoReal(nombre, !!id);
      return useQuery<T>({
        queryKey: clavesEntidad.una(nombre, id ?? ""),
        queryFn: () => cliente.get(id as string),
        enabled: !!id,
      });
    },
    useCrear: () => useMutacion((datos: NuevaEntidad<T>) => cliente.create(datos)),
    useCrearVarias: () => useMutacion((datos: NuevaEntidad<T>[]) => cliente.bulkCreate(datos)),
    useActualizar: () => useMutacion(({ id, cambios }: { id: string; cambios: CambiosEntidad<T> }) => cliente.update(id, cambios)),
    useBorrar: () => useMutacion((id: string) => cliente.delete(id)),
    useBorrarVarias: () => useMutacion((ids: string[]) => cliente.deleteMany(ids)),
  };
}
