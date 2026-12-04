import { useMemo, useState } from "react";
import { GripVertical, Grid, Plus, Smartphone, X, Zap, type LucideIcon } from "lucide-react";
import { DragDropContext, Draggable, Droppable, type DropResult } from "@hello-pangea/dnd";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { getPref, setPref } from "@/lib/uiPrefs";
import {
  BARRA_POR_DEFECTO, MAX_BARRA, MIN_BARRA, elementosBarra, elementosMenu, guardarBarra, leerBarraGuardada,
} from "../navegacion";
import { usePaginasDesactivadas } from "../api";
import { useEtiquetas } from "../hooks";

const LS_WIDGETS_ACTIVOS = "pena_widgets_activos_v2";
const LS_WIDGETS_ORDEN = "pena_widgets_orden_v2";

function leerListaLocal(clave: string): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(clave) || "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

/** El widget "accesos" de Inicio va en sentido contrario al cajón: uno u otro. */
function sincronizarWidgetAccesos(conCajon: boolean) {
  const activos = leerListaLocal(LS_WIDGETS_ACTIVOS);
  if (conCajon) {
    localStorage.setItem(LS_WIDGETS_ACTIVOS, JSON.stringify(activos.filter(id => id !== "accesos")));
  } else if (!activos.includes("accesos")) {
    localStorage.setItem(LS_WIDGETS_ACTIVOS, JSON.stringify(["accesos", ...activos]));
    const orden = leerListaLocal(LS_WIDGETS_ORDEN);
    if (!orden.includes("accesos")) localStorage.setItem(LS_WIDGETS_ORDEN, JSON.stringify(["accesos", ...orden]));
  }
}

function cambiarPref(clave: string, valor: boolean) {
  setPref(clave, valor);
  window.dispatchEvent(new Event("uiPrefChanged"));
}

/** Tarjeta de Ajustes para configurar la navegación inferior del móvil. */
export default function ConfigBarraInferior() {
  const desactivadas = usePaginasDesactivadas();
  const etiquetas = useEtiquetas();
  const opciones = useMemo(() => elementosMenu(desactivadas, etiquetas), [desactivadas, etiquetas]);
  const [activos, setActivos] = useState<string[]>(
    () => elementosBarra(leerBarraGuardada(), [], etiquetas).map(e => e.pagina),
  );
  const [cajon, setCajon] = useState(() => getPref("pena_show_app_drawer", true));
  const [etiquetaApps, setEtiquetaApps] = useState(() => getPref("pena_show_apps_label", false));

  // Solo cuentan los accesos que siguen existiendo y no están desactivados
  const elementosActivos = activos
    .map(k => opciones.find(o => o.pagina === k))
    .filter((o): o is NonNullable<typeof o> => !!o);
  const disponibles = opciones.filter(o => !activos.includes(o.pagina));

  const guardar = (claves: string[]) => {
    setActivos(claves);
    guardarBarra(claves);
  };
  const quitar = (clave: string) => {
    if (elementosActivos.length <= MIN_BARRA) return;
    guardar(elementosActivos.map(e => e.pagina).filter(k => k !== clave));
  };
  const anadir = (clave: string) => {
    if (elementosActivos.length >= MAX_BARRA) return;
    guardar([...elementosActivos.map(e => e.pagina), clave]);
  };
  const alSoltar = (r: DropResult) => {
    if (!r.destination) return;
    const lista = elementosActivos.map(e => e.pagina);
    const [movido] = lista.splice(r.source.index, 1);
    lista.splice(r.destination.index, 0, movido);
    guardar(lista);
  };
  const elegirModo = (conCajon: boolean) => {
    setCajon(conCajon);
    cambiarPref("pena_show_app_drawer", conCajon);
    sincronizarWidgetAccesos(conCajon);
  };

  return (
    <div className="mt-5 rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-sm sm:p-5">
      <div className="mb-1 flex items-center gap-3">
        <Smartphone className="h-5 w-5 text-marca" />
        <h2 className="font-bold text-marca">Navegación inferior</h2>
      </div>
      <div className="mb-4 text-xs text-muted-foreground">
        Personaliza los accesos directos del menú inferior (mín. {MIN_BARRA}, máx. {MAX_BARRA})
      </div>

      <div className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Acceso rápido a secciones</div>
      <div className="mb-5 grid grid-cols-2 gap-2">
        <OpcionModo activa={cajon} icono={Grid} titulo="Cajón de apps" detalle="Cuadrícula de todas las secciones" onElegir={() => elegirModo(true)} />
        <OpcionModo activa={!cajon} icono={Zap} titulo="Accesos directos" detalle="Widget en el dashboard de inicio" onElegir={() => elegirModo(false)} />
      </div>

      {cajon && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl bg-muted px-4 py-3">
          <div>
            <div className="text-sm font-semibold text-foreground">Mostrar etiqueta "Apps"</div>
            <div className="text-xs text-muted-foreground">Texto debajo del icono del cajón</div>
          </div>
          <Switch
            aria-label='Mostrar etiqueta "Apps"'
            checked={etiquetaApps}
            onCheckedChange={v => { setEtiquetaApps(v); cambiarPref("pena_show_apps_label", v); }}
          />
        </div>
      )}

      <DragDropContext onDragEnd={alSoltar}>
        <Droppable droppableId="bottom-nav">
          {provisto => (
            <div {...provisto.droppableProps} ref={provisto.innerRef} className="mb-4 space-y-1.5">
              {elementosActivos.map((e, i) => {
                const Icono = e.icono;
                return (
                  <Draggable key={e.pagina} draggableId={e.pagina} index={i}>
                    {(p, estado) => (
                      <div
                        ref={p.innerRef}
                        {...p.draggableProps}
                        className={cn(
                          "flex items-center gap-3 rounded-xl px-2 py-1.5 transition-colors",
                          estado.isDragging ? "bg-primary/5 shadow-md" : "bg-muted",
                        )}
                      >
                        <div
                          {...p.dragHandleProps}
                          aria-label={`Mover ${e.etiqueta}`}
                          className="flex h-9 w-8 shrink-0 cursor-grab items-center justify-center text-muted-foreground active:cursor-grabbing"
                        >
                          <GripVertical className="h-4 w-4" />
                        </div>
                        <Icono className="h-4 w-4 shrink-0 text-marca" />
                        <div className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">{e.etiqueta}</div>
                        <button
                          type="button"
                          onClick={() => quitar(e.pagina)}
                          disabled={elementosActivos.length <= MIN_BARRA}
                          aria-label={`Quitar ${e.etiqueta}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-20"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </Draggable>
                );
              })}
              {provisto.placeholder}
            </div>
          )}
        </Droppable>
      </DragDropContext>

      {disponibles.length > 0 && elementosActivos.length < MAX_BARRA && (
        <div>
          <div className="mb-2 text-xs font-semibold text-muted-foreground">Añadir acceso directo</div>
          <div className="flex flex-wrap gap-2">
            {disponibles.map(e => {
              const Icono = e.icono;
              return (
                <button
                  key={e.pagina}
                  type="button"
                  onClick={() => anadir(e.pagina)}
                  className="flex min-h-9 items-center gap-1.5 rounded-lg bg-primary/5 px-3 py-1.5 text-xs font-medium text-marca transition-colors hover:bg-primary/10"
                >
                  <Icono className="h-3.5 w-3.5" />
                  <Plus className="h-3 w-3" />
                  {e.etiqueta}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => guardar(BARRA_POR_DEFECTO)}
        className="mt-4 min-h-9 text-xs text-muted-foreground underline hover:text-marca"
      >
        Restablecer por defecto
      </button>
    </div>
  );
}

interface OpcionModoProps {
  activa: boolean;
  icono: LucideIcon;
  titulo: string;
  detalle: string;
  onElegir: () => void;
}

function OpcionModo({ activa, icono: Icono, titulo, detalle, onElegir }: OpcionModoProps) {
  return (
    <button
      type="button"
      onClick={onElegir}
      aria-pressed={activa}
      className={cn(
        "flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-semibold transition-colors",
        activa ? "border-primary/40 bg-primary/10 text-marca" : "border-border bg-muted text-muted-foreground hover:border-muted-foreground/40",
      )}
    >
      <Icono className={cn("h-5 w-5", !activa && "text-muted-foreground/60")} />
      {titulo}
      <span className="text-center text-[10px] font-normal leading-tight">{activa ? "✓ Activado" : detalle}</span>
    </button>
  );
}
