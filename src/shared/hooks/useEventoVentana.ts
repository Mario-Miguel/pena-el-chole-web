// Hooks para valores que otras partes de la app cambian y anuncian con
// eventos de `window` (uiPrefChanged, appLabelsChanged, themeChanged...).

import { useEffect, useRef, useState } from "react";

/** Escucha uno o varios eventos de `window`. El manejador puede cambiar sin volver a suscribirse. */
export function useEventoVentana(eventos: readonly string[], manejador: (e: Event) => void) {
  const ref = useRef(manejador);
  ref.current = manejador;
  const clave = eventos.join(",");
  useEffect(() => {
    const lista = clave.split(",");
    const fn = (e: Event) => ref.current(e);
    lista.forEach(ev => window.addEventListener(ev, fn));
    return () => lista.forEach(ev => window.removeEventListener(ev, fn));
  }, [clave]);
}

/** Lee un valor y lo vuelve a leer cada vez que llega alguno de los `eventos`. */
export function useValorSincronizado<T>(leer: () => T, eventos: readonly string[]): T {
  const [valor, setValor] = useState(leer);
  useEventoVentana(eventos, () => setValor(leer()));
  return valor;
}
