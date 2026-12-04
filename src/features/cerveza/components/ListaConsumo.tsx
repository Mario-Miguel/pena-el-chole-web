import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { EstadoVacio } from "@/shared/ui";
import { INVITADOS_ID, medalla, ordenarRanking } from "../logica";
import type { CuentaCerveza, Pendientes } from "../tipos";
import { FilaCerveza } from "./FilaCerveza";

interface ListaConsumoProps {
  cuentas: readonly CuentaCerveza[];
  precio: number;
  pendientes: Pendientes;
  avatarDe: (cuenta: CuentaCerveza) => string | null;
  onSumar: (cuenta: CuentaCerveza) => void;
  onRestar: (cuenta: CuentaCerveza) => void;
  onLimpiar: (cuenta: CuentaCerveza) => void;
}

/** Buscador + una fila por socio (ranking) + invitados al final. */
export function ListaConsumo({ cuentas, precio, pendientes, avatarDe, onSumar, onRestar, onLimpiar }: ListaConsumoProps) {
  const [busqueda, setBusqueda] = useState("");
  const ranking = useMemo(() => ordenarRanking(cuentas), [cuentas]);
  const invitados = cuentas.find(c => c.id === INVITADOS_ID);
  const q = busqueda.trim().toLowerCase();
  const filtradas = q ? ranking.filter(c => c.nombre.toLowerCase().includes(q)) : ranking;

  const fila = (c: CuentaCerveza, destacada = false) => (
    <FilaCerveza key={c.id} cuenta={c} precio={precio} avatarUrl={avatarDe(c)}
      medalla={destacada ? null : medalla(ranking, c)} pendientes={pendientes[c.id]?.length ?? 0}
      onSumar={onSumar} onRestar={onRestar} onLimpiar={onLimpiar} destacada={destacada} />
  );

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Buscar persona..."
          className="h-11 rounded-xl bg-card pl-9" type="search" />
      </div>

      {filtradas.map(c => fila(c))}
      {ranking.length === 0 && <EstadoVacio titulo="Aún no hay nadie en la lista." />}

      {invitados && (
        <div className="mt-2 border-t-2 border-dashed border-border pt-3">{fila(invitados, true)}</div>
      )}
    </div>
  );
}
