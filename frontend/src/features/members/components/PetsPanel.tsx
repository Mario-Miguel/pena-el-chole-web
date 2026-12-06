import { useMemo, useState } from "react";
import { PawPrint, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import UnderConstruction from "@/components/shared/UnderConstruction";
import { Loading, ConfirmDialog, LoadError, EmptyState, StatusBadge, Section } from "@/shared/ui";
import { Pets } from "../api";
import type { Member } from "../types";
import { speciesEmoji, speciesLabel, byName } from "../logic";
import { NewPetDialog } from "./NewPetDialog";
import { notifyFailure } from "@/shared/lib/toasts";

interface PetsPanelProps {
  /** Posibles dueños. */
  integrantes: readonly Member[];
  puedeGestionar: boolean;
}

/**
 * Mascotas de los integrantes ("Patitas de la Peña").
 * Nota: como antes de migrar, ninguna página lo muestra todavía; el backend
 * de `Pet` (paquete `pet`) tampoco existe aún.
 */
export function PetsPanel(props: PetsPanelProps) {
  return (
    <UnderConstruction entidades={["Mascota"]} compacto titulo="Mascotas">
      <ContenidoMascotas {...props} />
    </UnderConstruction>
  );
}

function ContenidoMascotas({ integrantes, puedeGestionar }: PetsPanelProps) {
  const { data, isLoading, isError, error, refetch } = Pets.useList();
  const borrar = Pets.useDelete();
  const [nuevaAbierta, setNuevaAbierta] = useState(false);
  const [aBorrar, setABorrar] = useState<string | null>(null);
  const mascotas = useMemo(() => [...(data ?? [])].sort(byName), [data]);

  const eliminar = async () => {
    if (!aBorrar) return;
    try { await borrar.mutateAsync(aBorrar); }
    catch (e) { notifyFailure(e, "No se pudo eliminar la mascota"); }
    finally { setABorrar(null); }
  };

  return (
    <Section
      title={<span className="flex items-center gap-2">🐾 Patitas de la Peña <StatusBadge tone="danger">{mascotas.length}</StatusBadge></span>}
      actions={puedeGestionar && (
        <Button size="icon" variant="ghost" onClick={() => setNuevaAbierta(true)} aria-label="Añadir mascota" className="h-9 w-9 rounded-full">
          <Plus className="h-4 w-4" />
        </Button>
      )}
    >
      {isLoading ? <Loading /> : isError ? <LoadError error={error} onRetry={() => void refetch()} />
        : mascotas.length === 0 ? (
          <EmptyState icon={PawPrint} title="Aún no hay mascotas registradas"
            description={puedeGestionar ? <>Pulsa <strong>+</strong> para añadir.</> : undefined} />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {mascotas.map(m => (
              <div key={m.id} className="flex items-center gap-3 rounded-xl bg-muted p-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-destructive/10 text-xl">
                  {m.foto_url ? <img src={m.foto_url} alt={m.nombre} className="h-full w-full object-cover" /> : speciesEmoji(m.especie)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-foreground">{m.nombre}</p>
                  <p className="text-xs text-muted-foreground">{speciesLabel(m.especie)}{m.raza ? ` · ${m.raza}` : ""}</p>
                  {m.duenio_nombre && <p className="text-xs font-medium text-destructive">Dueño: {m.duenio_nombre}</p>}
                  {m.descripcion && <p className="mt-0.5 truncate text-xs text-muted-foreground">{m.descripcion}</p>}
                </div>
                {puedeGestionar && (
                  <Button size="icon" variant="ghost" onClick={() => setABorrar(m.id)} aria-label={`Eliminar ${m.nombre}`}
                    className="shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}

      {puedeGestionar && <NewPetDialog abierto={nuevaAbierta} onCerrar={() => setNuevaAbierta(false)} integrantes={integrantes} />}
      <ConfirmDialog
        open={!!aBorrar}
        message="¿Eliminar esta mascota? Esta acción no se puede deshacer."
        confirmText="Eliminar"
        onConfirm={() => void eliminar()}
        onCancel={() => setABorrar(null)}
      />
    </Section>
  );
}
