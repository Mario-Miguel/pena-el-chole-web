import { useMemo, useState } from "react";
import { ArrowDownWideNarrow, ArrowUpNarrowWide, Search, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EstadoVacio, Seccion, Segmentado, TablaAdaptable, type Columna } from "@/shared/ui";
import { cn } from "@/lib/utils";
import { balanceDe, fmt, ordenarBalances, toNum, type ClaveOrdenBalance } from "../../logica";
import type { BalanceUsuario } from "../../tipos";

const ORDEN = [
  { valor: "debe", etiqueta: "Debe" },
  { valor: "haber", etiqueta: "Haber" },
  { valor: "balance", etiqueta: "Balance" },
] as const;

// Balance = debe − haber: positivo es que la persona debe dinero a la peña.
const colorBalance = (n: number) => (n > 0 ? "text-destructive" : n < 0 ? "text-exito" : "text-muted-foreground");

const COLUMNAS: Columna<BalanceUsuario>[] = [
  {
    clave: "nombre", titulo: "Usuario", movil: "titulo",
    celda: b => (
      <span className="flex items-center gap-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-marca">
          <User className="h-3.5 w-3.5" />
        </span>
        <span className="font-medium text-foreground">{b.nombre}</span>
      </span>
    ),
  },
  { clave: "debe", titulo: "Debe", alinear: "derecha", celda: b => <span className="font-medium text-destructive">{fmt(b.debe)}</span> },
  { clave: "haber", titulo: "Haber", alinear: "derecha", celda: b => <span className="font-medium text-exito">{fmt(b.haber)}</span> },
  {
    clave: "balance", titulo: "Balance", alinear: "derecha",
    celda: b => <span className={cn("font-bold", colorBalance(balanceDe(b)))}>{fmt(balanceDe(b))}</span>,
  },
];

/** Debe y haber de cada persona (cuotas, cerveza, tickets, pagos...). */
export function BalanceUsuarios({ balances }: { balances: BalanceUsuario[] }) {
  const [texto, setTexto] = useState("");
  const [orden, setOrden] = useState<ClaveOrdenBalance>("balance");
  const [desc, setDesc] = useState(true);

  const filtrados = useMemo(() => ordenarBalances(balances, texto, orden, desc), [balances, texto, orden, desc]);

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
    <Seccion sinRelleno>
      <div className="space-y-3 border-b border-border p-4">
        <div className="grid grid-cols-3 gap-2">
          {total("Total debe", totalDebe, "text-destructive")}
          {total("Total haber", totalHaber, "text-exito")}
          {total("Balance", totalBalance, totalBalance >= 0 ? "text-destructive" : "text-exito")}
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={texto} onChange={e => setTexto(e.target.value)} placeholder="Buscar usuario..." className="pl-9" />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Ordenar por</span>
          <Segmentado opciones={ORDEN} valor={orden} onCambiar={setOrden} />
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setDesc(d => !d)}
            aria-label={desc ? "Orden descendente" : "Orden ascendente"}>
            {desc ? <ArrowDownWideNarrow /> : <ArrowUpNarrowWide />}
          </Button>
        </div>
      </div>
      <TablaAdaptable filas={filtrados} columnas={COLUMNAS} claveFila={b => b.nombre}
        vacio={<EstadoVacio icono={User} titulo="Sin usuarios que mostrar." />} />
    </Seccion>
  );
}
