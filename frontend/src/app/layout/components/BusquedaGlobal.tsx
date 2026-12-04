import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Eraser, Search, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Integrantes } from "@/features/integrantes/api";
import { DocumentosBusqueda } from "../api";
import { useEventoVentana } from "@/shared/hooks/useEventoVentana";
import { buscar } from "../logica";
import { ResultadosBusqueda } from "./ResultadosBusqueda";

/** Botón de búsqueda de la cabecera (Ctrl+K) y su panel. */
export function BusquedaGlobal() {
  const [abierto, setAbierto] = useState(false);
  const [consulta, setConsulta] = useState("");
  const entrada = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  // Se cargan la primera vez que se abre; React Query las guarda en caché
  const integrantes = Integrantes.useLista({ enabled: abierto, tiempoReal: false });
  const documentos = DocumentosBusqueda.useLista({ enabled: abierto, tiempoReal: false });

  useEffect(() => {
    if (!abierto) { setConsulta(""); return; }
    const t = setTimeout(() => entrada.current?.focus(), 50);
    return () => clearTimeout(t);
  }, [abierto]);

  useEventoVentana(["keydown"], ev => {
    const e = ev as KeyboardEvent;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      setAbierto(v => !v);
    }
    if (e.key === "Escape") setAbierto(false);
  });

  const resultados = useMemo(
    () => buscar(consulta, integrantes.data ?? [], documentos.data ?? []),
    [consulta, integrantes.data, documentos.data],
  );

  const ir = (pagina: string) => {
    navigate(createPageUrl(pagina));
    setAbierto(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-xl bg-primary-foreground/10 px-2.5 text-sm text-primary-foreground transition-colors hover:bg-primary-foreground/20"
        title="Buscar (Ctrl+K)"
        aria-label="Buscar"
      >
        <Search className="h-4 w-4" />
        <span className="hidden text-xs text-primary-foreground/70 sm:inline">Buscar…</span>
      </button>

      <AnimatePresence>
        {abierto && (
          <>
            <motion.div
              key="fondo"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-[70] bg-foreground/40 backdrop-blur-sm"
              onClick={() => setAbierto(false)}
            />
            <motion.div
              key="panel"
              role="dialog"
              aria-label="Búsqueda global"
              initial={{ opacity: 0, y: -12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.97 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-x-3 z-[80] mx-auto max-w-lg overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-2xl"
              style={{ top: "calc(env(safe-area-inset-top, 0px) + 0.75rem)" }}
            >
              <div className="flex items-center gap-2 border-b border-border py-1.5 pl-4 pr-1.5">
                <Search className="h-5 w-5 shrink-0 text-muted-foreground" />
                <input
                  ref={entrada}
                  type="text"
                  placeholder="Buscar integrantes, documentos, secciones…"
                  value={consulta}
                  onChange={e => setConsulta(e.target.value)}
                  className="min-w-0 flex-1 bg-transparent py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground"
                />
                {consulta && (
                  <BotonPanel titulo="Borrar texto" onPulsar={() => { setConsulta(""); entrada.current?.focus(); }}>
                    <Eraser className="h-4 w-4" />
                  </BotonPanel>
                )}
                <BotonPanel titulo="Cerrar" onPulsar={() => setAbierto(false)}>
                  <X className="h-4 w-4" />
                </BotonPanel>
              </div>
              <ResultadosBusqueda
                consulta={consulta}
                resultados={resultados}
                cargando={integrantes.isLoading || documentos.isLoading}
                onIr={ir}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

function BotonPanel({ titulo, onPulsar, children }: { titulo: string; onPulsar: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      // pointerdown para que no se pierda el foco del input antes de actuar
      onPointerDown={e => { e.preventDefault(); e.stopPropagation(); onPulsar(); }}
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      title={titulo}
      aria-label={titulo}
    >
      {children}
    </button>
  );
}
