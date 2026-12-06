import { useMemo } from "react";
import { Settings } from "lucide-react";
import { motion } from "framer-motion";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { cn } from "@/lib/utils";
import { barItems, readSavedBar, pageFromPath } from "../navigation";
import { useDisabledPages } from "../api";
import { useLandscape, useBottomBarState, useLabels } from "../hooks";
import { useSyncedValue } from "@/shared/hooks/useWindowEvent";
import type { MenuItem } from "../types";
import { AppDrawer } from "./AppDrawer";

const AJUSTES: MenuItem = { pagina: "Ajustes", etiqueta: "Ajustes", icono: Settings };

/**
 * Navegación de móvil (por debajo de md). Tres formas:
 * - vertical, columna a la izquierda: en horizontal;
 * - cajón de apps: solo el botón de la cuadrícula;
 * - accesos directos configurables con Ajustes fijo en el centro.
 */
export function BottomBar() {
  const location = useLocation();
  const actual = pageFromPath(location.pathname);
  const estado = useBottomBarState();
  const apaisado = useLandscape();
  const desactivadas = useDisabledPages();
  const etiquetas = useLabels();
  // Se vuelve a leer cuando la configuración (Ajustes) guarda la selección
  const guardada = useSyncedValue(readSavedBar, ["bottomNavUpdated"]);
  const elementos = useMemo(
    () => barItems(guardada, desactivadas, etiquetas),
    [guardada, desactivadas, etiquetas],
  );

  if (!estado.mostrada) return null;

  if (apaisado) {
    return (
      <nav
        aria-label="Navegación"
        className="pl-safe fixed bottom-0 left-0 top-0 z-50 flex w-14 flex-col items-center justify-around overflow-y-auto border-r border-border bg-card/95 py-2 backdrop-blur-md md:hidden"
      >
        {elementos.map(e => (
          <EnlaceBarra key={e.pagina} elemento={e} activo={actual === e.pagina} compacto />
        ))}
      </nav>
    );
  }

  if (estado.modoCajon) {
    return (
      <nav aria-label="Navegación" className="pb-safe fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card/95 backdrop-blur-md md:hidden">
        <div className="flex flex-col items-center justify-center px-1 py-2">
          <AppDrawer />
          {estado.etiquetaCajon && <span className="text-[10px] font-medium text-muted-foreground">Apps</span>}
        </div>
      </nav>
    );
  }

  const mitad = Math.floor(elementos.length / 2);
  return (
    <nav
      aria-label="Navegación"
      data-tour="bottom-nav"
      className="pb-safe fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card/95 backdrop-blur-md md:hidden"
    >
      <div className="flex items-stretch justify-around px-1 py-2">
        {[...elementos.slice(0, mitad), AJUSTES, ...elementos.slice(mitad)].map(e => (
          <EnlaceBarra key={e.pagina} elemento={e} activo={actual === e.pagina} />
        ))}
      </div>
    </nav>
  );
}

interface EnlaceBarraProps {
  elemento: MenuItem;
  activo: boolean;
  /** Columna vertical en horizontal: iconos y textos más pequeños. */
  compacto?: boolean;
}

function EnlaceBarra({ elemento, activo, compacto = false }: EnlaceBarraProps) {
  const Icono = elemento.icono;
  return (
    <Link
      to={createPageUrl(elemento.pagina)}
      aria-current={activo ? "page" : undefined}
      className={cn(
        "relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1",
        compacto ? "w-12" : "min-w-0 max-w-[5.5rem] flex-1",
        activo ? "text-brand" : "text-muted-foreground",
      )}
    >
      {activo && (
        <motion.span
          layoutId="barra-inferior-activa"
          className="absolute inset-0 rounded-xl bg-primary/10"
          transition={{ type: "spring", bounce: 0.3, duration: 0.4 }}
        />
      )}
      <motion.span whileTap={{ scale: 0.85 }} className="relative flex w-full flex-col items-center gap-0.5">
        <Icono size={compacto ? 20 : 22} strokeWidth={activo ? 2.5 : 1.8} />
        <span
          className={cn(
            "max-w-full truncate font-medium leading-tight",
            compacto ? "max-w-12 text-[8px]" : "text-[10px]",
          )}
        >
          {elemento.etiqueta}
        </span>
      </motion.span>
    </Link>
  );
}
