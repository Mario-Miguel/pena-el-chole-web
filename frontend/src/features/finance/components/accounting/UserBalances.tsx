import { useMemo, useState } from "react";
import { ArrowDownWideNarrow, ArrowUpNarrowWide, Search, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, Section, SegmentedControl, ResponsiveTable, type Column } from "@/shared/ui";
import { cn } from "@/lib/utils";
import { balanceOf, fmt, sortBalances, toNum, type BalanceSortKey } from "../../logic";
import type { UserBalance } from "../../types";

const ORDEN = [
  { value: "debe", label: "Debe" },
  { value: "haber", label: "Haber" },
  { value: "balance", label: "Balance" },
] as const;

// Balance = debe − haber: positivo es que la persona debe dinero a la peña.
const colorBalance = (n: number) => (n > 0 ? "text-destructive" : n < 0 ? "text-success" : "text-muted-foreground");

const COLUMNAS: Column<UserBalance>[] = [
  {
    key: "nombre", title: "Usuario", mobile: "title",
    cell: b => (
      <span className="flex items-center gap-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-brand">
          <User className="h-3.5 w-3.5" />
        </span>
        <span className="font-medium text-foreground">{b.nombre}</span>
      </span>
    ),
  },
  { key: "debe", title: "Debe", align: "right", cell: b => <span className="font-medium text-destructive">{fmt(b.debe)}</span> },
  { key: "haber", title: "Haber", align: "right", cell: b => <span className="font-medium text-success">{fmt(b.haber)}</span> },
  {
    key: "balance", title: "Balance", align: "right",
    cell: b => <span className={cn("font-bold", colorBalance(balanceOf(b)))}>{fmt(balanceOf(b))}</span>,
  },
];

/** Debe y haber de cada persona (cuotas, cerveza, tickets, pagos...). */
export function UserBalances({ balances }: { balances: UserBalance[] }) {
  const [texto, setTexto] = useState("");
  const [orden, setOrden] = useState<BalanceSortKey>("balance");
  const [desc, setDesc] = useState(true);

  const filtrados = useMemo(() => sortBalances(balances, texto, orden, desc), [balances, texto, orden, desc]);

  const totalDebe = balances.reduce((s, b) => s + toNum(b.debe), 0);
  const totalHaber = balances.reduce((s, b) => s + toNum(b.haber), 0);
  const totalBalance = totalDebe - totalHaber;

  const total = (etiqueta: string, valor: number, color: string) => (
    <div className="text-center">
      <p className="text-xs text-muted-foreground">{etiqueta}</p>
      <p className={cn("text-sm font-bold tabular-nums", color)}>{fmt(valor)}</p>
    </div>
  );

  return (
    <Section noPadding>
      <div className="space-y-3 border-b border-border p-4">
        <div className="grid grid-cols-3 gap-2">
          {total("Total debe", totalDebe, "text-destructive")}
          {total("Total haber", totalHaber, "text-success")}
          {total("Balance", totalBalance, totalBalance >= 0 ? "text-destructive" : "text-success")}
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={texto} onChange={e => setTexto(e.target.value)} placeholder="Buscar usuario..." className="pl-9" />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Ordenar por</span>
          <SegmentedControl options={ORDEN} value={orden} onChange={setOrden} />
          <Button variant="outline" size="icon" onClick={() => setDesc(d => !d)}
            aria-label={desc ? "Orden descendente" : "Orden ascendente"}>
            {desc ? <ArrowDownWideNarrow /> : <ArrowUpNarrowWide />}
          </Button>
        </div>
      </div>
      <ResponsiveTable rows={filtrados} columns={COLUMNAS} rowKey={b => b.nombre}
        empty={<EmptyState icon={User} title="Sin usuarios que mostrar." />} />
    </Section>
  );
}
