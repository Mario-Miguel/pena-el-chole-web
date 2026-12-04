// Entidades de la cerveza y hooks de datos (React Query + tiempo real).

import { useMemo } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { clavesEntidad, definirEntidad } from "@/api/entidades";
import { ConfiguracionesApp } from "@/api/configuracion";
import { Integrantes } from "@/features/integrantes/api";
import type { CervezaPago, ConsumoCerveza, LoteCerveza } from "./tipos";
import {
  PRECIO_CERVEZA_KEY, calcularCuentas, precioDeConfig, sumarCuenta,
} from "./logica";

export const LotesCerveza = definirEntidad<LoteCerveza>("LoteCerveza");
export const ConsumosCerveza = definirEntidad<ConsumoCerveza>("ConsumoCerveza");
export const PagosCerveza = definirEntidad<CervezaPago>("CervezaPago");

// ── Consultas ──

/** Consumos sin archivar (los que cuentan). */
export const useConsumosAbiertos = () => ConsumosCerveza.useLista({ filtro: { archivado: false } });
/** Pagos sin archivar (los que cuentan). */
export const usePagosAbiertos = () => PagosCerveza.useLista({ filtro: { archivado: false } });
/** Lotes del inventario, el más reciente primero. */
export const useLotes = () => LotesCerveza.useLista({ sort: "-fecha" });

/** Precio por cerveza (AppConfig `cerveza_precio`, 0,5 € por defecto). */
export function usePrecioCerveza() {
  const consulta = ConfiguracionesApp.useLista({ filtro: { clave: PRECIO_CERVEZA_KEY } });
  const precio = useMemo(() => precioDeConfig(consulta.data ?? []), [consulta.data]);
  return { ...consulta, precio };
}

// ── Mutaciones ──

/** useMutation que, al acabar (bien o mal), invalida las entidades indicadas. */
function useMutacion<V, R>(entidades: string[], fn: (v: V) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation<R, Error, V>({
    mutationFn: fn,
    onSettled: () => Promise.all(entidades.map(e => qc.invalidateQueries({ queryKey: clavesEntidad.todas(e) }))),
  });
}

export function useGuardarPrecio() {
  return useMutacion([ConfiguracionesApp.nombre], async (valor: number) => {
    const existentes = await ConfiguracionesApp.cliente.filter({ clave: PRECIO_CERVEZA_KEY });
    if (existentes.length > 0) return ConfiguracionesApp.cliente.update(existentes[0].id, { valor: valor.toString() });
    return ConfiguracionesApp.cliente.create({ clave: PRECIO_CERVEZA_KEY, valor: valor.toString() });
  });
}

/** Quita una cerveza de un consumo: resta 1 o lo borra si era el último. */
export function useQuitarConsumo() {
  return useMutacion([ConsumosCerveza.nombre], async (consumo: ConsumoCerveza) => {
    if (consumo.cantidad > 1) await ConsumosCerveza.cliente.update(consumo.id, { cantidad: consumo.cantidad - 1 });
    else await ConsumosCerveza.cliente.delete(consumo.id);
  });
}

/** Borra varios consumos uno a uno (delete-many puede estar limitado a admins). */
export function useBorrarConsumos() {
  return useMutacion([ConsumosCerveza.nombre], (ids: string[]) =>
    Promise.all(ids.map(id => ConsumosCerveza.cliente.delete(id))));
}

/** Pone stock_minimo en todos los lotes de un tipo. */
export function useActualizarMinimo() {
  return useMutacion([LotesCerveza.nombre], ({ lotes, valor }: { lotes: LoteCerveza[]; valor: number }) =>
    Promise.all(lotes.map(l => LotesCerveza.cliente.update(l.id, { stock_minimo: valor }))));
}

interface DatosArchivar {
  anio: number;
  claveArchivo: string;
  valorArchivo: string;
  consumos: ConsumoCerveza[];
  pagos: CervezaPago[];
}

/** Guarda el resumen del año y archiva (no borra) los consumos y pagos abiertos. */
export function useArchivarAnio() {
  return useMutacion(
    [ConfiguracionesApp.nombre, ConsumosCerveza.nombre, PagosCerveza.nombre],
    async ({ anio, claveArchivo, valorArchivo, consumos, pagos }: DatosArchivar) => {
      await ConfiguracionesApp.cliente.create({ clave: claveArchivo, valor: valorArchivo });
      const cambios = { archivado: true, anio_archivo: anio };
      await Promise.all([
        ...consumos.map(c => ConsumosCerveza.cliente.update(c.id, cambios)),
        ...pagos.map(p => PagosCerveza.cliente.update(p.id, cambios)),
      ]);
    },
  );
}

// ── Cargas sueltas (para páginas que aún no usan React Query) ──

export async function cargarPrecioCerveza(): Promise<number> {
  return precioDeConfig(await ConfiguracionesApp.cliente.filter({ clave: PRECIO_CERVEZA_KEY }));
}

/** Carga integrantes, consumos y pagos sin archivar y devuelve las cuentas. */
export async function cargarCuentasCerveza() {
  const [integrantes, consumos, pagos] = await Promise.all([
    Integrantes.cliente.list(),
    ConsumosCerveza.cliente.filter({ archivado: false }),
    PagosCerveza.cliente.filter({ archivado: false }),
  ]);
  return calcularCuentas(integrantes, consumos, pagos);
}

/** Cuenta de un solo integrante: { cervezas, pagado }. */
export async function cargarMiCuentaCerveza(integranteId: string | null | undefined) {
  if (!integranteId) return { cervezas: 0, pagado: 0 };
  const [consumos, pagos] = await Promise.all([
    ConsumosCerveza.cliente.filter({ integrante_id: integranteId, archivado: false }),
    PagosCerveza.cliente.filter({ integrante_id: integranteId, archivado: false }),
  ]);
  return sumarCuenta(consumos, pagos);
}
