import { useMemo, useState } from "react";
import { Search, TrendingDown, TrendingUp } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Insignia, Seccion } from "@/shared/ui";
import { cn } from "@/lib/utils";
import { fecha } from "@/shared/lib/formato";
import { FUENTES_CONTABILIDAD, etiquetaCategoria, filtrarMovimientosContables, fmt } from "../../logica";
import type { MovimientoContable } from "../../tipos";

const CATEGORIAS = ["todas", "cuota", "compra", "donacion", "subvencion", "evento", "deuda", "cerveza", "loteria", "ticket", "otros"];
const FUENTES = ["todas", "manual", "ticket", "cuota", "cerveza", "loteria", "pago", "deuda", "compra"];

function Filtro({ valor, onCambiar, opciones, etiqueta }: {
  valor: string; onCambiar: (v: string) => void; opciones: Array<[string, string]>; etiqueta: string;
}) {
  return (
    <Select value={valor} onValueChange={onCambiar}>
      <SelectTrigger className="h-9 min-w-0 flex-1 basis-28 text-xs" aria-label={etiqueta}><SelectValue /></SelectTrigger>
      <SelectContent>{opciones.map(([v, e]) => <SelectItem key={v} value={v}>{e}</SelectItem>)}</SelectContent>
    </Select>
  );
}

/** Lista de todos los movimientos consolidados con buscador y filtros. */
export function MovimientosConsolidados({ movimientos }: { movimientos: MovimientoContable[] }) {
  const [texto, setTexto] = useState("");
  const [categoria, setCategoria] = useState("todas");
  const [tipo, setTipo] = useState("todos");
  const [fuente, setFuente] = useState("todas");

  const filtrados = useMemo(
    () => filtrarMovimientosContables(movimientos, { texto, categoria, tipo, fuente }),
    [movimientos, texto, categoria, tipo, fuente],
  );

  return (
    <Seccion sinRelleno>
      <div className="space-y-3 border-b border-border p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={texto} onChange={e => setTexto(e.target.value)} placeholder="Buscar por concepto, usuario, notas..." className="pl-9" />
        </div>
        <div className="flex flex-wrap gap-2">
          <Filtro etiqueta="Tipo" valor={tipo} onCambiar={setTipo}
            opciones={[["todos", "Todos"], ["ingreso", "Ingresos"], ["gasto", "Gastos"]]} />
          <Filtro etiqueta="Categoría" valor={categoria} onCambiar={setCategoria}
            opciones={CATEGORIAS.map(c => [c, c === "todas" ? "Todas categorías" : etiquetaCategoria(c)])} />
          <Filtro etiqueta="Fuente" valor={fuente} onCambiar={setFuente}
            opciones={FUENTES.map(f => [f, f === "todas" ? "Todas fuentes" : FUENTES_CONTABILIDAD[f] || f])} />
        </div>
        <p className="text-xs text-muted-foreground">{filtrados.length} movimientos</p>
      </div>

      <div className="max-h-[500px] divide-y divide-border overflow-y-auto">
        {filtrados.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Sin movimientos con los filtros actuales.</p>
        ) : filtrados.map((m, i) => {
          const ingreso = m.tipo === "ingreso";
          const Icono = ingreso ? TrendingUp : TrendingDown;
          return (
            <div key={i} className="flex items-center gap-3 px-4 py-3">
              <div className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                ingreso ? "bg-exito/10 text-exito" : "bg-destructive/10 text-destructive")}>
                <Icono className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">{m.concepto}</p>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                  <span>{fecha(m.fecha) || "—"}</span>
                  {m.usuario && <span>· {m.usuario}</span>}
                  <span>· {FUENTES_CONTABILIDAD[m.fuente] || m.fuente}</span>
                  <Insignia className="text-[10px]">{etiquetaCategoria(m.categoria)}</Insignia>
                </div>
              </div>
              <p className={cn("shrink-0 text-sm font-bold tabular-nums", ingreso ? "text-exito" : "text-destructive")}>
                {ingreso ? "+" : "−"}{fmt(m.cantidad)}
              </p>
            </div>
          );
        })}
      </div>
    </Seccion>
  );
}
