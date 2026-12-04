import { useMemo, useState } from "react";
import { Check, Pencil, RotateCcw } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { DialogoAdaptable } from "@/shared/ui";
import { useAuth } from "@/components/auth/AuthContext";
import { elementosDeRol, elementosMenu } from "../navegacion";
import { usePaginasDesactivadas } from "../api";
import { useEtiquetas } from "../hooks";
import { useValorSincronizado } from "@/shared/hooks/useEventoVentana";
import { guardarAppsCajon, leerAppsCajon, leerTamanoIconoCajon, todasLasAppsCajon } from "../cajonApps";

/** Botón de cuadrícula de la barra inferior que abre todas las secciones. */
export function CajonApps() {
  const [abierto, setAbierto] = useState(false);
  const [editando, setEditando] = useState(false);
  const seleccion = useValorSincronizado(leerAppsCajon, ["drawerAppsChanged"]);
  const tamanoIcono = useValorSincronizado(leerTamanoIconoCajon, ["drawerIconSizeChanged"]);
  const { sesion } = useAuth();
  const desactivadas = usePaginasDesactivadas();
  const etiquetas = useEtiquetas();

  const todas = useMemo(() => elementosMenu(desactivadas, etiquetas), [desactivadas, etiquetas]);
  const visibles = useMemo(
    () => [...todas.filter(e => seleccion.includes(e.pagina)), ...elementosDeRol(sesion, "largo")],
    [todas, seleccion, sesion],
  );

  const cambiarAbierto = (v: boolean) => {
    setAbierto(v);
    if (!v) setEditando(false);
  };

  const alternarPagina = (pagina: string) =>
    guardarAppsCajon(seleccion.includes(pagina) ? seleccion.filter(p => p !== pagina) : [...seleccion, pagina]);

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        style={{ width: tamanoIcono + 16 }}
        className={cn(
          "flex h-12 items-center justify-center rounded-xl text-muted-foreground transition-colors",
          abierto ? "bg-primary/10 text-marca" : "hover:bg-primary/5",
        )}
        title="Cajón de apps"
        aria-label="Cajón de apps"
      >
        <svg width={tamanoIcono} height={tamanoIcono} viewBox="0 0 20 20" fill="none" aria-hidden>
          {[[2, 2], [11, 2], [2, 11], [11, 11]].map(([x, y]) => (
            <rect key={`${x}-${y}`} x={x} y={y} width="7" height="7" rx="1.5" fill="currentColor" fillOpacity="0.7" />
          ))}
        </svg>
      </button>

      <DialogoAdaptable
        abierto={abierto}
        onCambiar={cambiarAbierto}
        titulo={editando ? "Editar cajón de apps" : "Todas las secciones"}
        ancho="sm"
        pie={editando ? (
          <>
            <Button variant="outline" onClick={() => guardarAppsCajon(todasLasAppsCajon())}>
              <RotateCcw className="h-4 w-4" /> Mostrar todas
            </Button>
            <Button onClick={() => setEditando(false)}>
              <Check className="h-4 w-4" /> Hecho
            </Button>
          </>
        ) : (
          <Button variant="ghost" className="text-muted-foreground" onClick={() => setEditando(true)}>
            <Pencil className="h-4 w-4" /> Editar contenido del cajón
          </Button>
        )}
      >
        {editando ? (
          <div className="space-y-0.5">
            {todas.map(e => {
              const activa = seleccion.includes(e.pagina);
              return (
                <button
                  key={e.pagina}
                  type="button"
                  onClick={() => alternarPagina(e.pagina)}
                  aria-pressed={activa}
                  className={cn(
                    "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors",
                    activa ? "bg-primary/5" : "hover:bg-muted",
                  )}
                >
                  <span className="w-6 text-center text-lg leading-none">{e.emoji}</span>
                  <div className={cn("flex-1 text-sm font-medium", activa ? "text-foreground" : "text-muted-foreground/60")}>
                    {e.etiqueta}
                  </div>
                  <span
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 transition-colors",
                      activa ? "border-primary bg-primary text-primary-foreground" : "border-border",
                    )}
                  >
                    {activa && <Check className="h-3 w-3" />}
                  </span>
                </button>
              );
            })}
          </div>
        ) : visibles.length === 0 ? (
          <div className="py-6 text-center text-sm text-muted-foreground">Sin apps seleccionadas.</div>
        ) : (
          <div className="grid grid-cols-4 gap-1.5 pb-2">
            {visibles.map(e => (
              <Link
                key={e.pagina}
                to={createPageUrl(e.pagina)}
                onClick={() => cambiarAbierto(false)}
                className="group flex min-h-16 flex-col items-center gap-1 rounded-xl p-2 transition-colors hover:bg-primary/5"
              >
                <span className="text-2xl leading-none">{e.emoji}</span>
                <div className="line-clamp-2 text-center text-[11px] font-medium leading-tight text-muted-foreground group-hover:text-marca">
                  {e.etiqueta}
                </div>
              </Link>
            ))}
          </div>
        )}
      </DialogoAdaptable>
    </>
  );
}
