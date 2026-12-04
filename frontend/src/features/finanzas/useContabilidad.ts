// Carga todas las fuentes de dinero de la peña y las consolida (logica.ts).

import { useMemo } from "react";
import { useValorConfig } from "@/api/configuracion";
import { Cuotas, MovimientosCaja, PagosRegistrados, Presupuestos } from "./api";
import {
  ConsumosCerveza, DeudasProveedor, Integrantes, LotesCerveza, Loterias, PagosCerveza,
  Proveedores, TalonariosLoteria, TicketsFactura,
} from "./fuentes";
import { PRECIO_CERVEZA_KEY, consolidarContabilidad, precioCervezaDeConfig } from "./logica";

export function useContabilidad() {
  const consultas = {
    movimientosCaja: MovimientosCaja.useLista({ sort: "-fecha", limit: 500 }),
    tickets: TicketsFactura.useLista({ sort: "-created_date", limit: 200 }),
    cuotas: Cuotas.useLista({ sort: "-created_date", limit: 500 }),
    integrantes: Integrantes.useLista(),
    consumosCerveza: ConsumosCerveza.useLista({ filtro: { archivado: false } }),
    pagosCerveza: PagosCerveza.useLista({ sort: "-fecha", limit: 500 }),
    pagosRegistrados: PagosRegistrados.useLista({ sort: "-created_date", limit: 500 }),
    lotesCerveza: LotesCerveza.useLista({ sort: "-fecha", limit: 200 }),
    deudasProveedor: DeudasProveedor.useLista({ sort: "-created_date", limit: 200 }),
    loterias: Loterias.useLista({ sort: "-created_date", limit: 50 }),
    talonarios: TalonariosLoteria.useLista({ sort: "-created_date", limit: 500 }),
    proveedores: Proveedores.useLista({ sort: "nombre" }),
  };
  const presupuestos = Presupuestos.useLista({ sort: "-anio" });
  // Si falla la lectura del precio se usa el de por defecto (no bloquea la página)
  const precio = useValorConfig(PRECIO_CERVEZA_KEY);

  const todas = [...Object.values(consultas), presupuestos];
  const cargando = todas.some(c => c.isLoading) || precio.isLoading;
  const fallo = todas.find(c => c.isError);
  const actualizando = todas.some(c => c.isFetching);

  const c = consultas;
  const datos = useMemo(() => consolidarContabilidad({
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
    precioCerveza: precioCervezaDeConfig(precio.valor),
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
