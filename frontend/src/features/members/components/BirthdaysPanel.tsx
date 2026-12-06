import { useMemo, useState } from "react";
import { Cake } from "lucide-react";
import { Loading, LoadError } from "@/shared/ui";
import { Members } from "../api";
import type { Member } from "../types";
import { groupBirthdays } from "../logic";
import { BirthdayRow } from "./BirthdayRow";
import { BirthDateDialog } from "./BirthDateDialog";
import { notifyFailure } from "@/shared/lib/toasts";

interface BirthdaysPanelProps {
  /** Puede poner o cambiar fechas de nacimiento. */
  puedeEditar?: boolean;
}

/** Cumpleaños de los integrantes (sin las patitas), los más cercanos primero. */
export function BirthdaysPanel({ puedeEditar = false }: BirthdaysPanelProps) {
  const { data = [], isLoading, isError, error, refetch } = Members.useList();
  const actualizar = Members.useUpdate();
  const [editando, setEditando] = useState<Member | null>(null);

  const personas = useMemo(() => data.filter(i => i.categoria !== "patitas"), [data]);
  const { proximos, resto } = useMemo(() => groupBirthdays(personas), [personas]);

  const guardar = async (fecha: string) => {
    if (!editando) return;
    try {
      await actualizar.mutateAsync({ id: editando.id, changes: { fecha_nacimiento: fecha || null } });
      setEditando(null);
    } catch (e) {
      notifyFailure(e, "No se pudo guardar la fecha");
    }
  };

  if (isLoading) return <Loading className="py-8" />;
  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;

  const fila = ({ integrante, dias }: (typeof proximos)[number]) => (
    <BirthdayRow key={integrante.id} integrante={integrante} dias={dias}
      onEditar={puedeEditar ? () => setEditando(integrante) : undefined} />
  );

  return (
    <div className="space-y-4">
      {proximos.length > 0 && (
        <div>
          <p className="mb-2 flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-warning">
            <Cake className="h-3.5 w-3.5" /> Próximos 30 días
          </p>
          <div className="space-y-2">{proximos.map(fila)}</div>
        </div>
      )}

      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          {proximos.length > 0 ? "Resto del año" : "Todos los integrantes"}
        </p>
        <div className="space-y-2">{resto.map(fila)}</div>
      </div>

      {!puedeEditar && personas.every(i => !i.fecha_nacimiento) && (
        <p className="py-4 text-center text-xs text-muted-foreground">Aún no se han registrado fechas de nacimiento.</p>
      )}

      <BirthDateDialog integrante={editando} guardando={actualizar.isPending}
        onCerrar={() => setEditando(null)} onGuardar={guardar} />
    </div>
  );
}
