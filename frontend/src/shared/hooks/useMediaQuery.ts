import { useSyncExternalStore } from "react";

/** Breakpoints de Tailwind (px). Mantener en sintonía con tailwind.config.js. */
export const BREAKPOINTS = { sm: 640, md: 768, lg: 1024, xl: 1280 } as const;

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    cb => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", cb);
      return () => mql.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/**
 * true por debajo de `md` (768px): el mismo corte que usa Layout para
 * cambiar Sidebar por BottomNav. Para estilos usa clases `md:`; esto es solo
 * para cambiar de componente (Dialog ↔ Drawer, tabla ↔ tarjetas).
 */
export function useIsMobileScreen(): boolean {
  return !useMediaQuery(`(min-width: ${BREAKPOINTS.md}px)`);
}
