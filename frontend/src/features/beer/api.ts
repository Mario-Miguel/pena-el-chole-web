// Entidades de la cerveza y hooks de datos (React Query + tiempo real).

import { useMemo } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { entityKeys, defineEntity } from "@/api/entities";
import { AppConfigs } from "@/api/config";
import { Members } from "@/features/members/api";
import type { BeerPayment, BeerConsumption, BeerBatch } from "./types";
import {
  BEER_PRICE_KEY, calculateAccounts, priceFromConfig, sumAccount,
} from "./logic";

export const BeerBatches = defineEntity<BeerBatch>("LoteCerveza");
export const BeerConsumptions = defineEntity<BeerConsumption>("ConsumoCerveza");
export const BeerPayments = defineEntity<BeerPayment>("CervezaPago");

// ── Consultas ──

/** Consumos sin archivar (los que cuentan). */
export const useOpenConsumptions = () => BeerConsumptions.useList({ filter: { archivado: false } });
/** Pagos sin archivar (los que cuentan). */
export const useOpenPayments = () => BeerPayments.useList({ filter: { archivado: false } });
/** Lotes del inventario, el más reciente primero. */
export const useBatches = () => BeerBatches.useList({ sort: "-fecha" });

/** Precio por cerveza (AppConfig `cerveza_precio`, 0,5 € por defecto). */
export function useBeerPrice() {
  const consulta = AppConfigs.useList({ filter: { clave: BEER_PRICE_KEY } });
  const precio = useMemo(() => priceFromConfig(consulta.data ?? []), [consulta.data]);
  return { ...consulta, precio };
}

// ── Mutaciones ──

/** useMutation que, al acabar (bien o mal), invalida las entidades indicadas. */
function useMutacion<V, R>(entidades: string[], fn: (v: V) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation<R, Error, V>({
    mutationFn: fn,
    onSettled: () => Promise.all(entidades.map(e => qc.invalidateQueries({ queryKey: entityKeys.all(e) }))),
  });
}

export function useSavePrice() {
  return useMutacion([AppConfigs.nombre], async (valor: number) => {
    const existentes = await AppConfigs.client.filter({ clave: BEER_PRICE_KEY });
    if (existentes.length > 0) return AppConfigs.client.update(existentes[0].id, { valor: valor.toString() });
    return AppConfigs.client.create({ clave: BEER_PRICE_KEY, valor: valor.toString() });
  });
}

/** Quita una cerveza de un consumo: resta 1 o lo borra si era el último. */
export function useRemoveConsumption() {
  return useMutacion([BeerConsumptions.nombre], async (consumo: BeerConsumption) => {
    if (consumo.cantidad > 1) await BeerConsumptions.client.update(consumo.id, { cantidad: consumo.cantidad - 1 });
    else await BeerConsumptions.client.delete(consumo.id);
  });
}

/** Borra varios consumos uno a uno (delete-many puede estar limitado a admins). */
export function useDeleteConsumptions() {
  return useMutacion([BeerConsumptions.nombre], (ids: string[]) =>
    Promise.all(ids.map(id => BeerConsumptions.client.delete(id))));
}

/** Pone stock_minimo en todos los lotes de un tipo. */
export function useUpdateMinimum() {
  return useMutacion([BeerBatches.nombre], ({ lotes, valor }: { lotes: BeerBatch[]; valor: number }) =>
    Promise.all(lotes.map(l => BeerBatches.client.update(l.id, { stock_minimo: valor }))));
}

interface DatosArchivar {
  anio: number;
  claveArchivo: string;
  valorArchivo: string;
  consumos: BeerConsumption[];
  pagos: BeerPayment[];
}

/** Guarda el resumen del año y archiva (no borra) los consumos y pagos abiertos. */
export function useArchiveYear() {
  return useMutacion(
    [AppConfigs.nombre, BeerConsumptions.nombre, BeerPayments.nombre],
    async ({ anio, claveArchivo, valorArchivo, consumos, pagos }: DatosArchivar) => {
      await AppConfigs.client.create({ clave: claveArchivo, valor: valorArchivo });
      const cambios = { archivado: true, anio_archivo: anio };
      await Promise.all([
        ...consumos.map(c => BeerConsumptions.client.update(c.id, cambios)),
        ...pagos.map(p => BeerPayments.client.update(p.id, cambios)),
      ]);
    },
  );
}

// ── Cargas sueltas (para páginas que aún no usan React Query) ──

export async function loadBeerPrice(): Promise<number> {
  return priceFromConfig(await AppConfigs.client.filter({ clave: BEER_PRICE_KEY }));
}

/** Carga integrantes, consumos y pagos sin archivar y devuelve las cuentas. */
export async function loadBeerAccounts() {
  const [integrantes, consumos, pagos] = await Promise.all([
    Members.client.list(),
    BeerConsumptions.client.filter({ archivado: false }),
    BeerPayments.client.filter({ archivado: false }),
  ]);
  return calculateAccounts(integrantes, consumos, pagos);
}

/** Cuenta de un solo integrante: { cervezas, pagado }. */
export async function loadMyBeerAccount(integranteId: string | null | undefined) {
  if (!integranteId) return { cervezas: 0, pagado: 0 };
  const [consumos, pagos] = await Promise.all([
    BeerConsumptions.client.filter({ integrante_id: integranteId, archivado: false }),
    BeerPayments.client.filter({ integrante_id: integranteId, archivado: false }),
  ]);
  return sumAccount(consumos, pagos);
}
