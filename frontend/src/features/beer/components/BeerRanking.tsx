import { useMemo } from "react";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Section } from "@/shared/ui";
import type { BeerAccount } from "../types";

const recortar = (v: string) => (v && v.length > 16 ? v.slice(0, 15) + "…" : v);
// Del más intenso al más suave: los tres primeros destacan.
const OPACIDADES = [1, 0.8, 0.65, 0.35];

/** Top 10 de consumo en barras horizontales. */
export function BeerRanking({ cuentas }: { cuentas: readonly BeerAccount[] }) {
  const datos = useMemo(() => cuentas
    .filter(c => c.cervezas > 0)
    .sort((a, b) => b.cervezas - a.cervezas)
    .slice(0, 10)
    .map(c => ({ nombre: c.nombre || "—", cervezas: c.cervezas })), [cuentas]);

  if (datos.length === 0) return null;
  const alto = Math.max(180, datos.length * 30 + 24);

  return (
    <Section title="Ranking de consumo">
      <ResponsiveContainer width="100%" height={alto}>
        <BarChart data={datos} layout="vertical" margin={{ top: 0, right: 12, left: 0, bottom: 0 }}>
          <XAxis type="number" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} allowDecimals={false} />
          <YAxis type="category" dataKey="nombre" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} width={92} tickFormatter={recortar} />
          <Tooltip
            cursor={{ fill: "hsl(var(--muted))" }}
            contentStyle={{
              borderRadius: 12, border: "1px solid hsl(var(--border))", fontSize: 12,
              background: "hsl(var(--popover))", color: "hsl(var(--popover-foreground))",
            }}
            formatter={(v: number) => [`${v} 🍺`, "Cervezas"]}
          />
          <Bar dataKey="cervezas" radius={[0, 6, 6, 0]} barSize={18}>
            {datos.map((_, i) => (
              <Cell key={i} fill="hsl(var(--brand))" fillOpacity={OPACIDADES[Math.min(i, 3)]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </Section>
  );
}
