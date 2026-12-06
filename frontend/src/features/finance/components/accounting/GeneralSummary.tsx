import { AlertCircle, Scale, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Stat, StatGrid, Section, ResponsiveTable, type Column } from "@/shared/ui";
import { cn } from "@/lib/utils";
import {
  groupByCategory, calcBalance, calcExpenses, calcIncome, categoryLabel, fmt, type CategoryTotal,
} from "../../logic";
import type { AccountingMovement, SupplierPending, Budget } from "../../types";
import { BudgetComparison } from "./BudgetComparison";

interface Props {
  movimientos: AccountingMovement[];
  pendienteProveedores: SupplierPending;
  presupuestos: Budget[];
}

const signo = (n: number) => (n >= 0 ? "text-success" : "text-destructive");

const COLUMNAS: Column<CategoryTotal>[] = [
  { key: "categoria", title: "Categoría", mobile: "title", cell: c => categoryLabel(c.categoria) },
  { key: "ingresos", title: "Ingresos", align: "right", cell: c => <span className="text-success">{c.ingresos ? fmt(c.ingresos) : "—"}</span> },
  { key: "gastos", title: "Gastos", align: "right", cell: c => <span className="text-destructive">{c.gastos ? fmt(c.gastos) : "—"}</span> },
  {
    key: "neto", title: "Neto", align: "right",
    cell: c => <span className={cn("font-semibold", signo(c.ingresos - c.gastos))}>{fmt(c.ingresos - c.gastos)}</span>,
  },
];

/**
 * Resumen de Contabilidad: el dinero total de la peña (ingresos − gastos de
 * todas las fuentes), su desglose por categoría, las deudas con proveedores
 * que faltan por pagar y, aparte, la comparación con el Presupuesto del año.
 * El Presupuesto NO se suma al total: sus importes reales son los mismos
 * gastos e ingresos que ya entran por caja, tickets, cuotas…
 */
export function GeneralSummary({ movimientos, pendienteProveedores, presupuestos }: Props) {
  const ingresos = calcIncome(movimientos);
  const gastos = calcExpenses(movimientos);
  const balance = calcBalance(movimientos);
  const trasPagarDeudas = balance - pendienteProveedores.total;
  const porCategoria = groupByCategory(movimientos);

  return (
    <div className="space-y-4">
      <Section title="Dinero total de la peña">
        <p className={cn("text-3xl font-black tabular-nums", signo(balance))}>{fmt(balance)}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {fmt(ingresos)} de ingresos − {fmt(gastos)} de gastos, sumando caja, cuotas, cerveza, lotería, donaciones,
          tickets, pagos registrados y pagos a proveedores.
        </p>
        {pendienteProveedores.total > 0 && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-foreground">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            <span>
              Faltan por pagar <strong>{fmt(pendienteProveedores.total)}</strong> a proveedores
              ({pendienteProveedores.cantidad} deuda{pendienteProveedores.cantidad !== 1 ? "s" : ""}).
              Después de pagarlas quedarían{" "}
              <strong className={signo(trasPagarDeudas)}>{fmt(trasPagarDeudas)}</strong>.
            </span>
          </div>
        )}
      </Section>

      <StatGrid>
        <Stat label="Ingresos totales" value={fmt(ingresos)} icon={TrendingUp} tone="success" />
        <Stat label="Gastos totales" value={fmt(gastos)} icon={TrendingDown} tone="danger" />
        <Stat label="Balance" value={fmt(balance)} icon={Scale} tone={balance >= 0 ? "success" : "danger"} />
        <Stat label="Movimientos" value={movimientos.length} icon={Wallet} tone="brand" />
      </StatGrid>

      {porCategoria.length > 0 && (
        <Section title="Desglose por categoría" noPadding>
          <ResponsiveTable rows={porCategoria} columns={COLUMNAS} rowKey={c => c.categoria}
            footer={
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <span className="text-foreground">Total</span>
                <span className="flex flex-wrap gap-x-4 gap-y-1 tabular-nums">
                  <span className="text-success">{fmt(ingresos)}</span>
                  <span className="text-destructive">{fmt(gastos)}</span>
                  <span className={signo(balance)}>{fmt(balance)}</span>
                </span>
              </div>
            } />
        </Section>
      )}

      <BudgetComparison presupuestos={presupuestos} movimientos={movimientos} />

      {porCategoria.length > 0 && (
        <Section title="Ingresos vs gastos por categoría">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={porCategoria.map(c => ({ ...c, nombre: categoryLabel(c.categoria) }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="nombre" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} angle={-30} textAnchor="end" height={60} />
              <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} width={48} />
              <Tooltip formatter={(v) => fmt(v)}
                contentStyle={{ borderRadius: 12, background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", fontSize: 12 }} />
              <Bar dataKey="ingresos" fill="hsl(var(--success))" name="Ingresos" radius={[4, 4, 0, 0]} />
              <Bar dataKey="gastos" fill="hsl(var(--destructive))" name="Gastos" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Section>
      )}
    </div>
  );
}
