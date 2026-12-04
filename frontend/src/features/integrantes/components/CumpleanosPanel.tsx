import { useMemo, useState } from "react";
import { Cake } from "lucide-react";
import { Cargando, ErrorCarga } from "@/shared/ui";
import { Integrantes } from "../api";
import type { Integrante } from "../tipos";
import { agruparCumpleanos } from "../logica";
import { FilaCumpleanos } from "./FilaCumpleanos";
import { DialogoFechaNacimiento } from "./DialogoFechaNacimiento";
import { avisarFallo } from "@/shared/lib/avisos";

interface CumpleanosPanelProps {
  /** Puede poner o cambiar fechas de nacimiento. */
  puedeEditar?: boolean;
}

/** Cumpleaños de los integrantes (sin las patitas), los más cercanos primero. */
export function CumpleanosPanel({ puedeEditar = false }: CumpleanosPanelProps) {
  const { data = [], isLoading, isError, error, refetch } = Integrantes.useLista();
  const actualizar = Integrantes.useActualizar();
  const [editando, setEditando] = useState<Integrante | null>(null);

  const personas = useMemo(() => data.filter(i => i.categoria !== "patitas"), [data]);
  const { proximos, resto } = useMemo(() => agruparCumpleanos(personas), [personas]);

  const guardar = async (fecha: string) => {
    if (!editando) return;
    try {
      await actualizar.mutateAsync({ id: editando.id, cambios: { fecha_nacimiento: fecha || null } });
      setEditando(null);
    } catch (e) {
      avisarFallo(e, "No se pudo guardar la fecha");
    }
  };

  if (isLoading) return <Cargando className="py-8" />;
  if (isError) return <ErrorCarga error={error} onReintentar={() => void refetch()} />;

  const fila = ({ integrante, dias }: (typeof proximos)[number]) => (
    <FilaCumpleanos key={integrante.id} integrante={integrante} dias={dias}
      onEditar={puedeEditar ? () => setEditando(integrante) : undefined} />
  );

  return (
    <div className="space-y-4">
      {proximos.length > 0 && (
        <div>
          <p className="mb-2 flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-aviso">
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

      <DialogoFechaNacimiento integrante={editando} guardando={actualizar.isPending}
        onCerrar={() => setEditando(null)} onGuardar={guardar} />
    </div>
  );
}
