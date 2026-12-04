import { useMemo } from "react";
import { TrendingUp } from "lucide-react";
import { Bar, BarChart, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Seccion } from "@/shared/ui";
import { progresoActivas } from "../../logica";
import type { Loteria, TalonarioLoteria } from "../../tipos";

const COLOR_VENDIDAS = "hsl(var(--chart-1))";
const COLOR_PENDIENTES = "hsl(var(--chart-1) / 0.25)";
const EJE = { fontSize: 11, fill: "hsl(var(--muted-foreground))" };
const ESTILO_TOOLTIP = {
  contentStyle: {
    background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 8,
    color: "hsl(var(--popover-foreground))", fontSize: 12,
  },
  itemStyle: { color: "hsl(var(--popover-foreground))" },
};

/** Vendidas frente a pendientes en las campañas activas: total (donut) y por socio (barras). */
export function GraficoProgreso({ loterias, talonarios }: { loterias: readonly Loteria[]; talonarios: readonly TalonarioLoteria[] }) {
  const p = useMemo(() => progresoActivas(loterias, talonarios), [loterias, talonarios]);
  if (p.asignadas === 0) return null;

  const datosTarta = [
    { name: "Vendidas", value: p.vendidas, color: COLOR_VENDIDAS },
    { name: "Pendientes", value: p.pendientes, color: COLOR_PENDIENTES },
  ];

  return (
    <Seccion titulo={<span className="flex items-center gap-2"><TrendingUp className="h-4 w-4 text-marca" /> Progreso de ventas (campañas activas)</span>}>
      <div className="space-y-5">
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <div className="relative shrink-0">
            <PieChart width={140} height={140}>
              <Pie data={datosTarta} cx={65} cy={65} innerRadius={45} outerRadius={65} dataKey="value" startAngle={90} endAngle={-270} stroke="none">
                {datosTarta.map(d => <Cell key={d.name} fill={d.color} />)}
              </Pie>
              <Tooltip {...ESTILO_TOOLTIP} formatter={(v, n) => [`${v} participaciones`, n]} />
            </PieChart>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <p className="text-2xl font-black text-marca">{p.pct}%</p>
              <p className="text-[11px] text-muted-foreground">vendido</p>
            </div>
          </div>
          <div className="w-full flex-1 space-y-2">
            {datosTarta.map(d => (
              <div key={d.name}>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="font-semibold text-muted-foreground">{d.name}</span>
                  <span className="font-bold text-foreground">{d.value}</span>
                </div>
                <div className="h-2 rounded-full bg-muted">
                  <div className="h-2 rounded-full transition-all" style={{ width: `${(d.value / p.asignadas) * 100}%`, backgroundColor: d.color }} />
                </div>
              </div>
            ))}
            <p className="pt-1 text-xs text-muted-foreground">{p.asignadas} participaciones totales asignadas</p>
          </div>
        </div>

        {p.porSocio.length > 0 && (
          <div>
            <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Papeletas por socio (vendidas vs pendientes)</p>
            <ResponsiveContainer width="100%" height={Math.max(120, p.porSocio.length * 36)}>
              <BarChart data={p.porSocio} layout="vertical" margin={{ left: 0, right: 8, top: 0, bottom: 0 }}>
                <XAxis type="number" tick={EJE} allowDecimals={false} stroke="hsl(var(--border))" />
                <YAxis type="category" dataKey="nombre" tick={EJE} width={70} stroke="hsl(var(--border))" />
                <Tooltip {...ESTILO_TOOLTIP} cursor={{ fill: "hsl(var(--muted))" }} formatter={(v, n) => [`${v} papeletas`, n]} />
                <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Vendidas" stackId="a" fill={COLOR_VENDIDAS} />
                <Bar dataKey="Pendientes" stackId="a" fill={COLOR_PENDIENTES} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </Seccion>
  );
}
