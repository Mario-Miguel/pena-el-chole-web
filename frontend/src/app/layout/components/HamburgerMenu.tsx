import { useEffect, useMemo, useState } from "react";
import { Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { cn } from "@/lib/utils";
import { useAuth } from "@/app/auth/AuthContext";
import { itemsForRole, menuItems } from "../navigation";
import { useDisabledPages } from "../api";
import { useLabels, useMenuOrder } from "../hooks";
import { useWindowEvent } from "@/shared/hooks/useWindowEvent";

/** Menú desplegable de la cabecera con todas las páginas (opcional en Ajustes). */
export function HamburgerMenu() {
  const [abierto, setAbierto] = useState(false);
  const { sesion } = useAuth();
  const location = useLocation();
  const desactivadas = useDisabledPages();
  const etiquetas = useLabels();
  const orden = useMenuOrder();

  const elementos = useMemo(
    () => [...menuItems(desactivadas, etiquetas, orden), ...itemsForRole(sesion, "largo")],
    [desactivadas, etiquetas, orden, sesion],
  );

  useEffect(() => { setAbierto(false); }, [location.pathname]);
  useWindowEvent(["keydown"], e => { if ((e as KeyboardEvent).key === "Escape") setAbierto(false); });

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(v => !v)}
        className="relative z-[60] flex h-10 w-10 items-center justify-center rounded-xl text-primary-foreground transition-colors hover:bg-primary-foreground/10"
        aria-label="Menú"
        aria-expanded={abierto}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={abierto ? "x" : "menu"}
            initial={{ rotate: abierto ? -90 : 90, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            exit={{ rotate: abierto ? 90 : -90, opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            {abierto ? <X className="h-7 w-7" /> : <Menu className="h-7 w-7" />}
          </motion.span>
        </AnimatePresence>
      </button>

      <AnimatePresence>
        {abierto && (
          <>
            <motion.div
              key="fondo"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-[55]"
              onClick={() => setAbierto(false)}
            />
            <motion.nav
              key="menu"
              initial={{ opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className="fixed right-3 z-[60] w-64 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-2xl"
              style={{ top: "calc(4rem + env(safe-area-inset-top, 0px) + 4px)" }}
            >
              <motion.div
                className="max-h-[calc(100dvh-6rem)] overflow-y-auto py-2"
                variants={{ show: { transition: { staggerChildren: 0.03, delayChildren: 0.05 } } }}
                initial="hidden"
                animate="show"
              >
                {elementos.map(e => {
                  const Icono = e.icono;
                  return (
                    <motion.div
                      key={e.pagina}
                      variants={{ hidden: { opacity: 0, x: -10 }, show: { opacity: 1, x: 0, transition: { duration: 0.18 } } }}
                    >
                      <Link
                        to={createPageUrl(e.pagina)}
                        className={cn(
                          "group flex min-h-11 items-center gap-3 px-5 py-2.5 transition-colors",
                          e.tipo === "admin" ? "text-warning hover:bg-warning/10"
                            : e.tipo === "cargo" ? "text-brand hover:bg-primary/10"
                              : "text-foreground hover:bg-primary/5 hover:text-brand",
                        )}
                      >
                        <Icono className={cn("h-5 w-5 shrink-0", e.tipo === "normal" && "text-muted-foreground group-hover:text-brand")} />
                        <span className="text-sm font-medium tracking-wide">{e.etiqueta}</span>
                      </Link>
                    </motion.div>
                  );
                })}
              </motion.div>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
