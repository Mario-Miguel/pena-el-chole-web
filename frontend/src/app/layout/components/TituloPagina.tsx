import { useLocation } from "react-router-dom";
import { etiquetaDe, iconoDe, paginaDeRuta } from "../navegacion";
import { useEtiquetas } from "../hooks";

/** Nombre de la página actual bajo el nombre de la app, en la cabecera. */
export function TituloPagina() {
  const location = useLocation();
  const etiquetas = useEtiquetas();
  const pagina = paginaDeRuta(location.pathname);
  const etiqueta = etiquetaDe(pagina, etiquetas);
  if (!etiqueta || pagina === "Inicio") return null;
  const Icono = iconoDe(pagina);

  return (
    <span className="flex min-w-0 items-center gap-1.5 text-sm font-semibold text-primary-foreground/90">
      <Icono size={14} strokeWidth={2} className="shrink-0 text-primary-foreground/70" />
      <span className="truncate">{etiqueta}</span>
    </span>
  );
}
