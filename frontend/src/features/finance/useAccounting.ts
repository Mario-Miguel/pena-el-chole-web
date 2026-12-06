// Carga todas las fuentes de dinero de la peña y las consolida (logica.ts).

import { useMemo } from "react";
import { useConfigValue } from "@/api/config";
import { Fees, CashMovements, RecordedPayments, Budgets } from "./api";
import {
  BeerConsumptions, SupplierDebts, Members, BeerBatches, Lotteries, BeerPayments,
  Suppliers, LotteryTicketBooks, Tickets,
} from "./sources";
import { BEER_PRICE_KEY, consolidateAccounting, beerPriceFromConfig } from "./logic";

export function useAccounting() {
  const consultas = {
    movimientosCaja: CashMovements.useList({ sort: "-fecha", limit: 500 }),
    tickets: Tickets.useList({ sort: "-created_date", limit: 200 }),
    cuotas: Fees.useList({ sort: "-created_date", limit: 500 }),
    integrantes: Members.useList(),
    consumosCerveza: BeerConsumptions.useList({ filter: { archivado: false } }),
    pagosCerveza: BeerPayments.useList({ sort: "-fecha", limit: 500 }),
    pagosRegistrados: RecordedPayments.useList({ sort: "-created_date", limit: 500 }),
    lotesCerveza: BeerBatches.useList({ sort: "-fecha", limit: 200 }),
    deudasProveedor: SupplierDebts.useList({ sort: "-created_date", limit: 200 }),
    loterias: Lotteries.useList({ sort: "-created_date", limit: 50 }),
    talonarios: LotteryTicketBooks.useList({ sort: "-created_date", limit: 500 }),
    proveedores: Suppliers.useList({ sort: "nombre" }),
  };
  const presupuestos = Budgets.useList({ sort: "-anio" });
  // Si falla la lectura del precio se usa el de por defecto (no bloquea la página)
  const precio = useConfigValue(BEER_PRICE_KEY);

  const todas = [...Object.values(consultas), presupuestos];
  const cargando = todas.some(c => c.isLoading) || precio.isLoading;
  const fallo = todas.find(c => c.isError);
  const actualizando = todas.some(c => c.isFetching);

  const c = consultas;
  const datos = useMemo(() => consolidateAccounting({
    movimientosCaja: c.movimientosCaja.data ?? [],
    tickets: c.tickets.data ?? [],
    cuotas: c.cuotas.data ?? [],
    integrantes: c.integrantes.data ?? [],
    consumosCerveza: c.consumosCerveza.data ?? [],
    pagosCerveza: c.pagosCerveza.data ?? [],
    pagosRegistrados: c.pagosRegistrados.data ?? [],
    lotesCerveza: c.lotesCerveza.data ?? [],
    deudasProveedor: c.deudasProveedor.data ?? [],
    loterias: c.loterias.data ?? [],
    talonarios: c.talonarios.data ?? [],
    proveedores: c.proveedores.data ?? [],
    precioCerveza: beerPriceFromConfig(precio.valor),
  }), [
    c.movimientosCaja.data, c.tickets.data, c.cuotas.data, c.integrantes.data, c.consumosCerveza.data,
    c.pagosCerveza.data, c.pagosRegistrados.data, c.lotesCerveza.data, c.deudasProveedor.data,
    c.loterias.data, c.talonarios.data, c.proveedores.data, precio.valor,
  ]);

  const recargar = () => { todas.forEach(q => void q.refetch()); void precio.refetch(); };

  return {
    ...datos,
    presupuestos: presupuestos.data ?? [],
    cargando,
    actualizando,
    error: fallo?.error ?? null,
    hayError: !!fallo,
    recargar,
  };
}
