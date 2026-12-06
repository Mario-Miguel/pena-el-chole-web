import { useMemo, useState } from "react";
import { ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDeliverTicketBooks } from "../../api";
import { groupByHolder, sortGroups, slipPrice } from "../../logic";
import type { Lottery, GroupOrder, TicketBook } from "../../types";
import { TicketBookGroup } from "../ticketbook/TicketBookGroup";
import { ConfirmDialog } from "@/shared/ui";
import { notifyError } from "@/shared/lib/toasts";

const ORDENES: Array<{ valor: GroupOrder; etiqueta: string }> = [
  { valor: "nombre", etiqueta: "A–Z" },
  { valor: "vendidas", etiqueta: "Más vendidas" },
  { valor: "talonarios", etiqueta: "Más talonarios" },
  { valor: "pendientes", etiqueta: "Más pendientes" },
];

interface TicketBookListProps {
  loteria: Lottery;
  /** Talonarios de esta lotería que se muestran (filtrados por la búsqueda). */
  talonarios: readonly TicketBook[];
  /** Todos los talonarios de la lotería (para numerar sin solapes). */
  todos: readonly TicketBook[];
  puedeEditar: boolean;
}

/** Talonarios de una lotería agrupados por titular, con orden y acciones masivas. */
export function TicketBookList({ loteria, talonarios, todos, puedeEditar }: TicketBookListProps) {
  const [orden, setOrden] = useState<GroupOrder>("nombre");
  const [expandirTodos, setExpandirTodos] = useState<boolean | null>(null);
  const [confirmarEntregados, setConfirmarEntregados] = useState(false);
  const entregarVarios = useDeliverTicketBooks();
  const grupos = useMemo(() => sortGroups(groupByHolder(talonarios), orden), [talonarios, orden]);

  const marcarTodosEntregados = async () => {
    try {
      await entregarVarios.mutateAsync({ talonarios, loterias: [loteria] });
      setConfirmarEntregados(false);
    } catch (err) {
      notifyError(err);
    }
  };

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <p className="text-xs font-bold uppercase text-muted-foreground">Talonarios ({talonarios.length})</p>
          {talonarios.length > 0 && (
            <Button variant="ghost" size="sm" className="text-brand" onClick={() => setExpandirTodos(v => v === false)}>
              <ChevronsUpDown /> {expandirTodos === false ? "Expandir todos" : "Contraer todos"}
            </Button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {talonarios.length > 1 && (
            <Select value={orden} onValueChange={v => setOrden(v as GroupOrder)}>
              <SelectTrigger className="h-8 w-auto gap-1 text-xs" aria-label="Ordenar"><SelectValue /></SelectTrigger>
              <SelectContent>
                {ORDENES.map(o => <SelectItem key={o.valor} value={o.valor}>{o.etiqueta}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          {puedeEditar && talonarios.length > 0 && (
            <Button variant="outline" size="sm" className="text-success" onClick={() => setConfirmarEntregados(true)}>
              ✓ Marcar todos entregados
            </Button>
          )}
        </div>
      </div>

      {talonarios.length === 0
        ? <p className="py-2 text-sm text-muted-foreground">No hay talonarios asignados aún</p>
        : grupos.map(g => (
          <TicketBookGroup key={g.clave} grupo={g} loteria={loteria} precio={slipPrice(loteria)}
            puedeEditar={puedeEditar} talLoteria={todos} expandirTodos={expandirTodos} />
        ))}

      <ConfirmDialog
        open={confirmarEntregados}
        message="¿Marcar TODOS los talonarios de esta campaña como entregados?"
        confirmText="Marcar todos"
        variant="default"
        onConfirm={marcarTodosEntregados}
        onCancel={() => setConfirmarEntregados(false)}
      />
    </div>
  );
}
