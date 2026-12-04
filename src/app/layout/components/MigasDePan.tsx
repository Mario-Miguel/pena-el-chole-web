import { ChevronRight, Home } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { etiquetaDe, paginaDeRuta } from "../navegacion";
import { useEtiquetas } from "../hooks";

/** "Inicio › Página" encima del contenido (solo escritorio, opcional en Ajustes). */
export function MigasDePan() {
  const location = useLocation();
  const etiquetas = useEtiquetas();
  const pagina = paginaDeRuta(location.pathname);
  const etiqueta = etiquetaDe(pagina, etiquetas);
  if (!pagina || pagina === "Inicio" || !etiqueta) return null;

  return (
    <nav aria-label="Ruta" className="hidden items-center gap-1 border-b border-border bg-muted px-4 py-1.5 text-xs text-muted-foreground md:flex">
      <Link to={createPageUrl("Inicio")} className="flex items-center gap-1 transition-colors hover:text-marca">
        <Home className="h-3 w-3" />
        <span>Inicio</span>
      </Link>
      <ChevronRight className="h-3 w-3 text-muted-foreground/50" />
      <div className="font-medium text-marca">{etiqueta}</div>
    </nav>
  );
}
