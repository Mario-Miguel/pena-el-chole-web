import { useMemo, useState } from "react";
import { ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useEntregarTalonarios } from "../../api";
import { agruparPorTitular, ordenarGrupos, precioPapeleta } from "../../logica";
import type { Loteria, OrdenGrupos, TalonarioLoteria } from "../../tipos";
import { GrupoTalonarios } from "../talonario/GrupoTalonarios";
import { DialogoConfirmar } from "@/shared/ui";
import { avisarError } from "@/shared/lib/avisos";

const ORDENES: Array<{ valor: OrdenGrupos; etiqueta: string }> = [
  { valor: "nombre", etiqueta: "A–Z" },
  { valor: "vendidas", etiqueta: "Más vendidas" },
  { valor: "talonarios", etiqueta: "Más talonarios" },
  { valor: "pendientes", etiqueta: "Más pendientes" },
];

interface ListaTalonariosProps {
  loteria: Loteria;
  /** Talonarios de esta lotería que se muestran (filtrados por la búsqueda). */
  talonarios: readonly TalonarioLoteria[];
  /** Todos los talonarios de la lotería (para numerar sin solapes). */
  todos: readonly TalonarioLoteria[];
  puedeEditar: boolean;
}

/** Talonarios de una lotería agrupados por titular, con orden y acciones masivas. */
export function ListaTalonarios({ loteria, talonarios, todos, puedeEditar }: ListaTalonariosProps) {
  const [orden, setOrden] = useState<OrdenGrupos>("nombre");
  const [expandirTodos, setExpandirTodos] = useState<boolean | null>(null);
  const [confirmarEntregados, setConfirmarEntregados] = useState(false);
  const entregarVarios = useEntregarTalonarios();
  const grupos = useMemo(() => ordenarGrupos(agruparPorTitular(talonarios), orden), [talonarios, orden]);

  const marcarTodosEntregados = async () => {
    try {
      await entregarVarios.mutateAsync({ talonarios, loterias: [loteria] });
      setConfirmarEntregados(false);
    } catch (err) {
      avisarError(err);
    }
  };

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <p className="text-xs font-bold uppercase text-muted-foreground">Talonarios ({talonarios.length})</p>
          {talonarios.length > 0 && (
            <Button variant="ghost" size="sm" className="text-marca" onClick={() => setExpandirTodos(v => v === false)}>
              <ChevronsUpDown /> {expandirTodos === false ? "Expandir todos" : "Contraer todos"}
            </Button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {talonarios.length > 1 && (
            <Select value={orden} onValueChange={v => setOrden(v as OrdenGrupos)}>
              <SelectTrigger className="h-8 w-auto gap-1 text-xs" aria-label="Ordenar"><SelectValue /></SelectTrigger>
              <SelectContent>
                {ORDENES.map(o => <SelectItem key={o.valor} value={o.valor}>{o.etiqueta}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          {puedeEditar && talonarios.length > 0 && (
            <Button variant="outline" size="sm" className="text-exito" onClick={() => setConfirmarEntregados(true)}>
              ✓ Marcar todos entregados
            </Button>
          )}
        </div>
      </div>

      {talonarios.length === 0
        ? <p className="py-2 text-sm text-muted-foreground">No hay talonarios asignados aún</p>
        : grupos.map(g => (
          <GrupoTalonarios key={g.clave} grupo={g} loteria={loteria} precio={precioPapeleta(loteria)}
            puedeEditar={puedeEditar} talLoteria={todos} expandirTodos={expandirTodos} />
        ))}

      <DialogoConfirmar
        abierto={confirmarEntregados}
        mensaje="¿Marcar TODOS los talonarios de esta campaña como entregados?"
        textoConfirmar="Marcar todos"
        variante="normal"
        onConfirmar={marcarTodosEntregados}
        onCancelar={() => setConfirmarEntregados(false)}
      />
    </div>
  );
}
