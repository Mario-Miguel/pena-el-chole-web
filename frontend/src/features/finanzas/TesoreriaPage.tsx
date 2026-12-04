import { useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Landmark, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Cargando, ErrorCarga, Estadistica, Pagina, RejillaEstadisticas, Seccion, Segmentado } from "@/shared/ui";
import { cn } from "@/lib/utils";
import { fechaCorta } from "@/shared/lib/formato";
import { Cuotas, MovimientosCaja } from "./api";
import { ItemsCompra } from "./fuentes";
import { aniosDeMovimientos, flujoMensual, formatoEuros, movimientosTesoreria } from "./logica";
import { GraficaFlujoMensual } from "./components/tesoreria/GraficaFlujoMensual";

type Filtro = "todos" | "ingreso" | "gasto";

/** Tesorería: flujo de caja anual (cuotas pagadas, compras hechas y libro de caja). */
export default function TesoreriaPage() {
  const cuotasQ = Cuotas.useLista({ filtro: { pagada: true } });
  const comprasQ = ItemsCompra.useLista({ filtro: { comprado: true } });
  const cajaQ = MovimientosCaja.useLista({ sort: "-created_date" });
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [anio, setAnio] = useState(() => new Date().getFullYear());

  const movimientos = useMemo(
    () => movimientosTesoreria(cuotasQ.data ?? [], comprasQ.data ?? [], cajaQ.data ?? []),
    [cuotasQ.data, comprasQ.data, cajaQ.data],
  );
  const anios = useMemo(() => {
    const lista = aniosDeMovimientos(movimientos);
    return lista.includes(anio) ? lista : [anio, ...lista].sort((a, b) => b - a);
  }, [movimientos, anio]);
  const delAnio = useMemo(() => movimientos.filter(m => new Date(m.fecha).getFullYear() === anio), [movimientos, anio]);
  const datosMensuales = useMemo(() => flujoMensual(delAnio), [delAnio]);

  const ingresos = delAnio.filter(m => m.tipo === "ingreso");
  const gastos = delAnio.filter(m => m.tipo === "gasto");
  const totalIngresos = ingresos.reduce((s, m) => s + m.importe, 0);
  const totalGastos = gastos.reduce((s, m) => s + m.importe, 0);
  const balance = totalIngresos - totalGastos;
  const filtrados = filtro === "todos" ? delAnio : delAnio.filter(m => m.tipo === filtro);

  const consultas = [cuotasQ, comprasQ, cajaQ];
  const fallo = consultas.find(q => q.isError);

  return (
    <Pagina titulo="Tesorería" descripcion="Flujo de caja y balance de la peña" icono={Landmark} ancho="md"
      acciones={movimientos.length > 0 && (
        <Select value={String(anio)} onValueChange={v => setAnio(parseInt(v, 10))}>
          <SelectTrigger className="sm:w-28" aria-label="Año"><SelectValue /></SelectTrigger>
          <SelectContent>{anios.map(a => <SelectItem key={a} value={String(a)}>{a}</SelectItem>)}</SelectContent>
        </Select>
      )}>
      {consultas.some(q => q.isLoading) ? <Cargando /> : fallo ? (
        <ErrorCarga error={fallo.error} onReintentar={() => consultas.forEach(q => void q.refetch())} />
      ) : (
        <>
          <RejillaEstadisticas className="lg:grid-cols-3">
            <Estadistica etiqueta="Ingresos" valor={formatoEuros(totalIngresos)} icono={TrendingUp} tono="exito" />
            <Estadistica etiqueta="Gastos" valor={formatoEuros(totalGastos)} icono={TrendingDown} tono="peligro" />
            <Estadistica etiqueta="Balance" valor={formatoEuros(balance)} icono={Wallet} tono={balance >= 0 ? "exito" : "peligro"}
              className="col-span-2 lg:col-span-1" />
          </RejillaEstadisticas>

          <Seccion titulo={`Flujo mensual ${anio}`}>
            <GraficaFlujoMensual datos={datosMensuales} />
          </Seccion>

          <Seccion sinRelleno>
            <div className="border-b border-border p-3">
              <Segmentado completo valor={filtro} onCambiar={setFiltro} className="[&>button]:min-h-8"
                opciones={[
                  { valor: "todos", etiqueta: `Todos (${delAnio.length})` },
                  { valor: "ingreso", etiqueta: `Ingresos (${ingresos.length})` },
                  { valor: "gasto", etiqueta: `Gastos (${gastos.length})` },
                ]} />
            </div>
            {filtrados.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">Sin movimientos</p>
            ) : (
              <div className="divide-y divide-border">
                {filtrados.map(m => {
                  const ingreso = m.tipo === "ingreso";
                  const Icono = ingreso ? ArrowUpRight : ArrowDownRight;
                  return (
                    <div key={m.id} className="flex items-center gap-3 px-4 py-3">
                      <div className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                        ingreso ? "bg-exito/10 text-exito" : "bg-destructive/10 text-destructive")}>
                        <Icono className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">{m.concepto}</p>
                        <p className="text-xs text-muted-foreground">{fechaCorta(m.fecha) || "-"} · {m.origen}</p>
                      </div>
                      <p className={cn("shrink-0 text-sm font-black tabular-nums", ingreso ? "text-exito" : "text-destructive")}>
                        {ingreso ? "+" : "-"}{formatoEuros(m.importe)}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </Seccion>
        </>
      )}
    </Pagina>
  );
}
