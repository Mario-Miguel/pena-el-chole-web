import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatoEuros } from "../../logica";

interface Props {
  datos: Array<{ mes: string; ingresos: number; gastos: number }>;
}

const nombreSerie = (v: unknown) => (v === "ingresos" ? "Ingresos" : "Gastos");
const eje = { fontSize: 10, fill: "hsl(var(--muted-foreground))" };

/** Barras de ingresos y gastos por mes. */
export function GraficaFlujoMensual({ datos }: Props) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={datos} barSize={10} barGap={2}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
        <XAxis dataKey="mes" tick={eje} axisLine={false} tickLine={false} interval={0} />
        <YAxis tick={eje} axisLine={false} tickLine={false} width={40}
          tickFormatter={(v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v))} />
        <Tooltip formatter={(v, nombre) => [formatoEuros(Number(v)), nombreSerie(nombre)]}
          contentStyle={{ borderRadius: 12, background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", fontSize: 12 }} />
        <Legend formatter={nombreSerie} iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
        <Bar dataKey="ingresos" fill="hsl(var(--exito))" radius={[4, 4, 0, 0]} />
        <Bar dataKey="gastos" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
