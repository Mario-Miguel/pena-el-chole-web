import { useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/auth/AuthContext";
import { agruparEnSecciones, elementosDeRol, elementosMenu, paginaDeRuta } from "../navegacion";
import { usePaginasDesactivadas } from "../api";
import { useEtiquetas } from "../hooks";
import type { ElementoMenu } from "../tipos";
import { BotonTema } from "./BotonTema";

/** La barra lateral se pega justo debajo de la cabecera (4rem + safe-area). */
const ALTO_CABECERA = "(4rem + env(safe-area-inset-top, 0px))";

interface BarraLateralProps {
  plegada: boolean;
  onAlternarPlegada: () => void;
}

/** Navegación de escritorio (md+), agrupada por secciones. */
export function BarraLateral({ plegada, onAlternarPlegada }: BarraLateralProps) {
  const location = useLocation();
  const { sesion } = useAuth();
  const desactivadas = usePaginasDesactivadas();
  const etiquetas = useEtiquetas();
  const actual = paginaDeRuta(location.pathname);

  const secciones = useMemo(
    () => agruparEnSecciones([...elementosMenu(desactivadas, etiquetas), ...elementosDeRol(sesion, "corto")]),
    [desactivadas, etiquetas, sesion],
  );

  return (
    <aside
      className={cn(
        "sticky hidden shrink-0 flex-col border-r border-border bg-card shadow-sm transition-[width] duration-300 md:flex",
        plegada ? "w-16" : "w-56",
      )}
      style={{ top: `calc${ALTO_CABECERA}`, height: `calc(100dvh - ${ALTO_CABECERA})` }}
    >
      <div className="flex shrink-0 justify-end px-2 pb-1 pt-3">
        <button
          type="button"
          onClick={onAlternarPlegada}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-primary/5 hover:text-marca"
          title={plegada ? "Expandir menú" : "Colapsar menú"}
          aria-label={plegada ? "Expandir menú" : "Colapsar menú"}
        >
          {plegada ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 pb-4">
        {secciones.map((seccion, i) => (
          <div
            key={seccion.titulo ?? "otros"}
            className={cn(i > 0 && "mt-3", !seccion.titulo && "border-t border-border pt-2")}
          >
            {seccion.titulo && !plegada && (
              <div className="px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground/60">
                {seccion.titulo}
              </div>
            )}
            {seccion.titulo && plegada && i > 0 && <div className="mx-2 my-2 border-t border-border" />}
            <div className="space-y-0.5">
              {seccion.elementos.map(e => (
                <EnlaceLateral key={e.pagina} elemento={e} activo={actual === e.pagina} plegada={plegada} />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className={cn("flex shrink-0 border-t border-border p-2", plegada ? "justify-center" : "justify-end")}>
        <BotonTema variante="lateral" />
      </div>
    </aside>
  );
}

function EnlaceLateral({ elemento, activo, plegada }: { elemento: ElementoMenu; activo: boolean; plegada: boolean }) {
  const Icono = elemento.icono;
  return (
    <Link
      to={createPageUrl(elemento.pagina)}
      title={plegada ? elemento.etiqueta : undefined}
      aria-current={activo ? "page" : undefined}
      className={cn(
        "group flex min-h-10 items-center gap-3 rounded-xl px-2 py-2 text-sm font-medium transition-colors",
        activo
          ? "bg-primary text-primary-foreground shadow-sm"
          : elemento.tipo === "admin"
            ? "text-aviso hover:bg-aviso/10"
            : elemento.tipo === "cargo"
              ? "text-marca hover:bg-primary/5"
              : "text-muted-foreground hover:bg-muted hover:text-marca",
      )}
    >
      <Icono
        className={cn(
          "h-5 w-5 shrink-0",
          !activo && elemento.tipo === "normal" && "text-muted-foreground/70 group-hover:text-marca",
        )}
      />
      {!plegada && <span className="truncate leading-tight">{elemento.etiqueta}</span>}
    </Link>
  );
}
