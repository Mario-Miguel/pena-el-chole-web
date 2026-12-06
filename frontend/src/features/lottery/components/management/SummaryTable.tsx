import { useMemo } from "react";
import { Euro } from "lucide-react";
import { Section, ResponsiveTable, type Column } from "@/shared/ui";
import { euros } from "@/shared/lib/format";
import { lotterySummary } from "../../logic";
import type { Lottery, TicketBook } from "../../types";
import { LotteryStatusBadge } from "../StatusBadges";

type Fila = ReturnType<typeof lotterySummary>;

const COLUMNAS: Column<Fila>[] = [
  { key: "nombre", title: "Campaña", mobile: "title", cell: f => <span className="font-semibold">{f.nombre}</span> },
  { key: "estado", title: "Estado", align: "center", cell: f => <LotteryStatusBadge estado={f.estado} /> },
  { key: "talonarios", title: "Talonarios", align: "center", cell: f => f.total },
  { key: "vendidas", title: "Vendidas", align: "center", cell: f => <span className="font-bold text-info">{f.vendidas}</span> },
  { key: "devueltas", title: "Devueltas", align: "center", cell: f => <span className="font-bold text-warning">{f.devueltas}</span> },
  { key: "pendientes", title: "Pendientes", align: "center", cell: f => <span className="font-bold text-destructive">{f.pendientes}</span> },
  { key: "recaudado", title: "Recaudado", align: "right", cell: f => <span className="font-black text-brand">{euros(f.recaudado)}</span> },
  { key: "entregados", title: "Entregados", align: "center", cell: f => <span className="font-bold text-success">{f.entregados}/{f.total}</span> },
];

/** Recaudación por campaña y total. */
export function SummaryTable({ loterias, talonarios }: { loterias: readonly Lottery[]; talonarios: readonly TicketBook[] }) {
  const filas = useMemo(() => loterias.map(l => lotterySummary(l, talonarios)), [loterias, talonarios]);
  if (filas.length === 0) return null;
  const total = filas.reduce((s, f) => s + f.recaudado, 0);

  return (
    <Section noPadding
      title={<span className="flex items-center gap-2"><Euro className="h-4 w-4 text-brand" /> Resumen global de recaudación</span>}
      actions={<span className="text-lg font-black text-brand">{euros(total)} total</span>}>
      <ResponsiveTable rows={filas} columns={COLUMNAS} rowKey={f => f.id}
        footer={<div className="flex justify-between"><span className="font-black">TOTAL</span><span className="font-black text-brand">{euros(total)}</span></div>} />
    </Section>
  );
}
