import { useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Landmark, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loading, LoadError, Stat, Page, StatGrid, Section, SegmentedControl } from "@/shared/ui";
import { cn } from "@/lib/utils";
import { shortDate } from "@/shared/lib/format";
import { Fees, CashMovements } from "./api";
import { PurchaseItems } from "./sources";
import { movementYears, monthlyFlow, formatEuros, treasuryMovements } from "./logic";
import { MonthlyFlowChart } from "./components/treasury/MonthlyFlowChart";

type Filtro = "todos" | "ingreso" | "gasto";

/** Tesorería: flujo de caja anual (cuotas pagadas, compras hechas y libro de caja). */
export default function TreasuryPage() {
  const cuotasQ = Fees.useList({ filter: { pagada: true } });
  const comprasQ = PurchaseItems.useList({ filter: { comprado: true } });
  const cajaQ = CashMovements.useList({ sort: "-created_date" });
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [anio, setAnio] = useState(() => new Date().getFullYear());

  const movimientos = useMemo(
    () => treasuryMovements(cuotasQ.data ?? [], comprasQ.data ?? [], cajaQ.data ?? []),
    [cuotasQ.data, comprasQ.data, cajaQ.data],
  );
  const anios = useMemo(() => {
    const lista = movementYears(movimientos);
    return lista.includes(anio) ? lista : [anio, ...lista].sort((a, b) => b - a);
  }, [movimientos, anio]);
  const delAnio = useMemo(() => movimientos.filter(m => new Date(m.fecha).getFullYear() === anio), [movimientos, anio]);
  const datosMensuales = useMemo(() => monthlyFlow(delAnio), [delAnio]);

  const ingresos = delAnio.filter(m => m.tipo === "ingreso");
  const gastos = delAnio.filter(m => m.tipo === "gasto");
  const totalIngresos = ingresos.reduce((s, m) => s + m.importe, 0);
  const totalGastos = gastos.reduce((s, m) => s + m.importe, 0);
  const balance = totalIngresos - totalGastos;
  const filtrados = filtro === "todos" ? delAnio : delAnio.filter(m => m.tipo === filtro);

  const consultas = [cuotasQ, comprasQ, cajaQ];
  const fallo = consultas.find(q => q.isError);

  return (
    <Page title="Tesorería" description="Flujo de caja y balance de la peña" icon={Landmark} width="md"
      actions={movimientos.length > 0 && (
        <Select value={String(anio)} onValueChange={v => setAnio(parseInt(v, 10))}>
          <SelectTrigger className="sm:w-28" aria-label="Año"><SelectValue /></SelectTrigger>
          <SelectContent>{anios.map(a => <SelectItem key={a} value={String(a)}>{a}</SelectItem>)}</SelectContent>
        </Select>
      )}>
      {consultas.some(q => q.isLoading) ? <Loading /> : fallo ? (
        <LoadError error={fallo.error} onRetry={() => consultas.forEach(q => void q.refetch())} />
      ) : (
        <>
          <StatGrid className="lg:grid-cols-3">
            <Stat label="Ingresos" value={formatEuros(totalIngresos)} icon={TrendingUp} tone="success" />
            <Stat label="Gastos" value={formatEuros(totalGastos)} icon={TrendingDown} tone="danger" />
            <Stat label="Balance" value={formatEuros(balance)} icon={Wallet} tone={balance >= 0 ? "success" : "danger"}
              className="col-span-2 lg:col-span-1" />
          </StatGrid>

          <Section title={`Flujo mensual ${anio}`}>
            <MonthlyFlowChart datos={datosMensuales} />
          </Section>

          <Section noPadding>
            <div className="border-b border-border p-3">
              <SegmentedControl fullWidth value={filtro} onChange={setFiltro} className="[&>button]:min-h-8"
                options={[
                  { value: "todos", label: `Todos (${delAnio.length})` },
                  { value: "ingreso", label: `Ingresos (${ingresos.length})` },
                  { value: "gasto", label: `Gastos (${gastos.length})` },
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
                        ingreso ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive")}>
                        <Icono className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">{m.concepto}</p>
                        <p className="text-xs text-muted-foreground">{shortDate(m.fecha) || "-"} · {m.origen}</p>
                      </div>
                      <p className={cn("shrink-0 text-sm font-black tabular-nums", ingreso ? "text-success" : "text-destructive")}>
                        {ingreso ? "+" : "-"}{formatEuros(m.importe)}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </Section>
        </>
      )}
    </Page>
  );
}
