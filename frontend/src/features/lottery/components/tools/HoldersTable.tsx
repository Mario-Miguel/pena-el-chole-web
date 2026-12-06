import { ProgressBar, StatusBadge, ResponsiveTable, type Column } from "@/shared/ui";
import { holderPending, percentage, type HolderSummary } from "../../logic";

const COLUMNAS: Column<HolderSummary>[] = [
  { key: "nombre", title: "Socio", mobile: "title", cell: s => <span className="font-semibold">{s.nombre}</span> },
  { key: "asig", title: "Asig.", align: "center", cell: s => s.totalAsignado },
  { key: "vend", title: "Vend.", align: "center", cell: s => <span className="font-bold text-info">{s.totalVendido}</span> },
  { key: "pend", title: "Pend.", align: "center", cell: s => <span className="font-bold text-warning">{Math.max(0, holderPending(s))}</span> },
  {
    key: "pct", title: "%", cell: s => {
      const pct = percentage(s.totalVendido, s.totalAsignado);
      return (
        <span className="flex items-center gap-1">
          <ProgressBar pct={pct} height="thin" className="min-w-10 flex-1" />
          <span className="w-9 text-right text-muted-foreground">{pct}%</span>
        </span>
      );
    },
  },
  {
    key: "estado", title: "Estado", align: "center", cell: s =>
      s.totalEntregado === s.talonarios.length ? <StatusBadge tone="success">✓</StatusBadge>
        : Math.max(0, holderPending(s)) === 0 ? <StatusBadge tone="info">Vend. todo</StatusBadge>
          : <StatusBadge tone="warning">Pendiente</StatusBadge>,
  },
];

/** Estado de ventas de cada titular. */
export function HoldersTable({ titulares }: { titulares: readonly HolderSummary[] }) {
  return <ResponsiveTable rows={titulares} columns={COLUMNAS} rowKey={s => s.clave} />;
}
