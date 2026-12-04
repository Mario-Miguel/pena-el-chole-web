import React from "react";
import { useEntidadesNoImplementadas } from "@/lib/backendDisponible";

/**
 * Aviso de "en construcción" para funciones cuyo backend aún no existe.
 * `compacto` lo muestra como una tarjeta pequeña dentro de otra vista.
 */
export function AvisoEnConstruccion({ entidades = [], titulo, compacto = false }) {
  if (compacto) {
    return (
      <div className="rounded-2xl border border-dashed border-amber-300 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800 p-4 text-center">
        <p className="text-sm font-bold text-amber-800 dark:text-amber-300">🚧 {titulo || "En construcción"}</p>
        <p className="text-xs text-amber-700/80 dark:text-amber-400/80 mt-1">Esta parte estará disponible pronto.</p>
      </div>
    );
  }
  return (
    <div className="max-w-md mx-auto px-4 py-16 text-center">
      <div className="text-6xl mb-4" aria-hidden>🚧</div>
      <h2 className="text-2xl font-black text-[#630027] dark:text-white">{titulo || "En construcción"}</h2>
      <p className="text-gray-500 dark:text-gray-400 text-sm mt-2">
        Estamos pasando esta sección al nuevo servidor de la peña. Vuelve dentro de poco.
      </p>
      {entidades.length > 0 && (
        <p className="text-[11px] text-gray-400 mt-6">Falta en el backend: {entidades.join(", ")}</p>
      )}
    </div>
  );
}

/**
 * Muestra los hijos si el backend tiene todas las `entidades`; si falta
 * alguna, muestra el aviso. Mientras se comprueba se pintan los hijos
 * (las lecturas de entidades que faltan devuelven [] y no rompen nada).
 * Con `ocultar` no se pinta nada en lugar del aviso (burbujas flotantes, etc.).
 */
export default function EnConstruccion({ entidades, titulo, compacto, ocultar = false, children }) {
  const faltan = useEntidadesNoImplementadas(entidades);
  if (faltan.length > 0 && ocultar) return null;
  if (faltan.length > 0) return <AvisoEnConstruccion entidades={faltan} titulo={titulo} compacto={compacto} />;
  return children;
}

/** Versión HOC: export default conBackend(MiComponente, ["Entidad"], { compacto: true }) */
export function conBackend(Componente, entidades, opciones = {}) {
  function ConBackend(props) {
    return (
      <EnConstruccion entidades={entidades} {...opciones}>
        <Componente {...props} />
      </EnConstruccion>
    );
  }
  ConBackend.displayName = `conBackend(${Componente.displayName || Componente.name})`;
  return ConBackend;
}
