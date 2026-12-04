import { Info } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { getPageConfig } from "@/lib/menuConfig";
import { paginaDeRuta } from "../navegacion";

interface AyudaIconoProps {
  /** Id de la sección de Ayuda. Sin él se busca el de la página actual en menuConfig. */
  section?: string;
}

/**
 * Icono de información que lleva a la sección de Ayuda correspondiente.
 *   <AyudaIcono section="almacen" />   o   <AyudaIcono />  (detecta la página)
 */
export default function AyudaIcono({ section }: AyudaIconoProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const config = section ? null : getPageConfig(paginaDeRuta(location.pathname));
  const idAyuda = section || (config && "helpId" in config ? config.helpId : null);
  if (!idAyuda) return null;

  return (
    <button
      type="button"
      onClick={() => navigate(`${createPageUrl("Ayuda")}#${idAyuda}`)}
      title="Ver ayuda de esta sección"
      aria-label="Ayuda"
      className="-m-1.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground/60 transition-colors hover:bg-muted hover:text-marca"
    >
      <Info className="h-5 w-5" />
    </button>
  );
}
