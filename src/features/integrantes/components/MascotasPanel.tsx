import { useMemo, useState } from "react";
import { PawPrint, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import EnConstruccion from "@/components/shared/EnConstruccion";
import { Cargando, DialogoConfirmar, ErrorCarga, EstadoVacio, Insignia, Seccion } from "@/shared/ui";
import { Mascotas } from "../api";
import type { Integrante } from "../tipos";
import { emojiEspecie, etiquetaEspecie, porNombre } from "../logica";
import { DialogoNuevaMascota } from "./DialogoNuevaMascota";
import { avisarFallo } from "@/shared/lib/avisos";

interface MascotasPanelProps {
  /** Posibles dueños. */
  integrantes: readonly Integrante[];
  puedeGestionar: boolean;
}

/**
 * Mascotas de los integrantes ("Patitas de la Peña").
 * Nota: como antes de migrar, ninguna página lo muestra todavía; el backend
 * de `Mascota` (paquete `pet`) tampoco existe aún.
 */
export function MascotasPanel(props: MascotasPanelProps) {
  return (
    <EnConstruccion entidades={["Mascota"]} compacto titulo="Mascotas">
      <ContenidoMascotas {...props} />
    </EnConstruccion>
  );
}

function ContenidoMascotas({ integrantes, puedeGestionar }: MascotasPanelProps) {
  const { data, isLoading, isError, error, refetch } = Mascotas.useLista();
  const borrar = Mascotas.useBorrar();
  const [nuevaAbierta, setNuevaAbierta] = useState(false);
  const [aBorrar, setABorrar] = useState<string | null>(null);
  const mascotas = useMemo(() => [...(data ?? [])].sort(porNombre), [data]);

  const eliminar = async () => {
    if (!aBorrar) return;
    try { await borrar.mutateAsync(aBorrar); }
    catch (e) { avisarFallo(e, "No se pudo eliminar la mascota"); }
    finally { setABorrar(null); }
  };

  return (
    <Seccion
      titulo={<span className="flex items-center gap-2">🐾 Patitas de la Peña <Insignia tono="peligro">{mascotas.length}</Insignia></span>}
      acciones={puedeGestionar && (
        <Button size="icon" variant="ghost" onClick={() => setNuevaAbierta(true)} aria-label="Añadir mascota" className="h-9 w-9 rounded-full">
          <Plus className="h-4 w-4" />
        </Button>
      )}
    >
      {isLoading ? <Cargando /> : isError ? <ErrorCarga error={error} onReintentar={() => void refetch()} />
        : mascotas.length === 0 ? (
          <EstadoVacio icono={PawPrint} titulo="Aún no hay mascotas registradas"
            descripcion={puedeGestionar ? <>Pulsa <strong>+</strong> para añadir.</> : undefined} />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {mascotas.map(m => (
              <div key={m.id} className="flex items-center gap-3 rounded-xl bg-muted p-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-destructive/10 text-xl">
                  {m.foto_url ? <img src={m.foto_url} alt={m.nombre} className="h-full w-full object-cover" /> : emojiEspecie(m.especie)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-foreground">{m.nombre}</p>
                  <p className="text-xs text-muted-foreground">{etiquetaEspecie(m.especie)}{m.raza ? ` · ${m.raza}` : ""}</p>
                  {m.duenio_nombre && <p className="text-xs font-medium text-destructive">Dueño: {m.duenio_nombre}</p>}
                  {m.descripcion && <p className="mt-0.5 truncate text-xs text-muted-foreground">{m.descripcion}</p>}
                </div>
                {puedeGestionar && (
                  <Button size="icon" variant="ghost" onClick={() => setABorrar(m.id)} aria-label={`Eliminar ${m.nombre}`}
                    className="h-8 w-8 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}

      {puedeGestionar && <DialogoNuevaMascota abierto={nuevaAbierta} onCerrar={() => setNuevaAbierta(false)} integrantes={integrantes} />}
      <DialogoConfirmar
        abierto={!!aBorrar}
        mensaje="¿Eliminar esta mascota? Esta acción no se puede deshacer."
        textoConfirmar="Eliminar"
        onConfirmar={() => void eliminar()}
        onCancelar={() => setABorrar(null)}
      />
    </Seccion>
  );
}
