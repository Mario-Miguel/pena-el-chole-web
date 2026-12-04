import { AlertCircle, Scale, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Estadistica, RejillaEstadisticas, Seccion, TablaAdaptable, type Columna } from "@/shared/ui";
import { cn } from "@/lib/utils";
import {
  agruparPorCategoria, calcBalance, calcGastos, calcIngresos, etiquetaCategoria, fmt, type TotalCategoria,
} from "../../logica";
import type { MovimientoContable, PendienteProveedores, Presupuesto } from "../../tipos";
import { ComparacionPresupuesto } from "./ComparacionPresupuesto";

interface Props {
  movimientos: MovimientoContable[];
  pendienteProveedores: PendienteProveedores;
  presupuestos: Presupuesto[];
}

const signo = (n: number) => (n >= 0 ? "text-exito" : "text-destructive");

const COLUMNAS: Columna<TotalCategoria>[] = [
  { clave: "categoria", titulo: "Categoría", movil: "titulo", celda: c => etiquetaCategoria(c.categoria) },
  { clave: "ingresos", titulo: "Ingresos", alinear: "derecha", celda: c => <span className="text-exito">{c.ingresos ? fmt(c.ingresos) : "—"}</span> },
  { clave: "gastos", titulo: "Gastos", alinear: "derecha", celda: c => <span className="text-destructive">{c.gastos ? fmt(c.gastos) : "—"}</span> },
  {
    clave: "neto", titulo: "Neto", alinear: "derecha",
    celda: c => <span className={cn("font-semibold", signo(c.ingresos - c.gastos))}>{fmt(c.ingresos - c.gastos)}</span>,
  },
];

/**
 * Resumen de Contabilidad: el dinero total de la peña (ingresos − gastos de
 * todas las fuentes), su desglose por categoría, las deudas con proveedores
 * que faltan por pagar y, aparte, la comparación con el Presupuesto del año.
 * El Presupuesto NO se suma al total: sus importes reales son los mismos
 * gastos e ingresos que ya entran por caja, tickets, cuotas…
 */
export function ResumenGeneral({ movimientos, pendienteProveedores, presupuestos }: Props) {
  const ingresos = calcIngresos(movimientos);
  const gastos = calcGastos(movimientos);
  const balance = calcBalance(movimientos);
  const trasPagarDeudas = balance - pendienteProveedores.total;
  const porCategoria = agruparPorCategoria(movimientos);

  return (
    <div className="space-y-4">
      <Seccion titulo="Dinero total de la peña">
        <p className={cn("text-3xl font-black tabular-nums", signo(balance))}>{fmt(balance)}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {fmt(ingresos)} de ingresos − {fmt(gastos)} de gastos, sumando caja, cuotas, cerveza, lotería, donaciones,
          tickets, pagos registrados y pagos a proveedores.
        </p>
        {pendienteProveedores.total > 0 && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-aviso/30 bg-aviso/10 px-3 py-2 text-xs text-foreground">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-aviso" />
            <span>
              Faltan por pagar <strong>{fmt(pendienteProveedores.total)}</strong> a proveedores
              ({pendienteProveedores.cantidad} deuda{pendienteProveedores.cantidad !== 1 ? "s" : ""}).
              Después de pagarlas quedarían{" "}
              <strong className={signo(trasPagarDeudas)}>{fmt(trasPagarDeudas)}</strong>.
            </span>
          </div>
        )}
      </Seccion>

      <RejillaEstadisticas>
        <Estadistica etiqueta="Ingresos totales" valor={fmt(ingresos)} icono={TrendingUp} tono="exito" />
        <Estadistica etiqueta="Gastos totales" valor={fmt(gastos)} icono={TrendingDown} tono="peligro" />
        <Estadistica etiqueta="Balance" valor={fmt(balance)} icono={Scale} tono={balance >= 0 ? "exito" : "peligro"} />
        <Estadistica etiqueta="Movimientos" valor={movimientos.length} icono={Wallet} tono="marca" />
      </RejillaEstadisticas>

      {porCategoria.length > 0 && (
        <Seccion titulo="Desglose por categoría" sinRelleno>
          <TablaAdaptable filas={porCategoria} columnas={COLUMNAS} claveFila={c => c.categoria}
            pie={
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <span className="text-foreground">Total</span>
                <span className="flex flex-wrap gap-x-4 gap-y-1 tabular-nums">
                  <span className="text-exito">{fmt(ingresos)}</span>
                  <span className="text-destructive">{fmt(gastos)}</span>
                  <span className={signo(balance)}>{fmt(balance)}</span>
                </span>
              </div>
            } />
        </Seccion>
      )}

      <ComparacionPresupuesto presupuestos={presupuestos} movimientos={movimientos} />

      {porCategoria.length > 0 && (
        <Seccion titulo="Ingresos vs gastos por categoría">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={porCategoria.map(c => ({ ...c, nombre: etiquetaCategoria(c.categoria) }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="nombre" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} angle={-30} textAnchor="end" height={60} />
              <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} width={48} />
              <Tooltip formatter={(v) => fmt(v)}
                contentStyle={{ borderRadius: 12, background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", fontSize: 12 }} />
              <Bar dataKey="ingresos" fill="hsl(var(--exito))" name="Ingresos" radius={[4, 4, 0, 0]} />
              <Bar dataKey="gastos" fill="hsl(var(--destructive))" name="Gastos" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Seccion>
      )}
    </div>
  );
}
