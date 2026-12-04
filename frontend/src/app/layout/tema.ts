// Modo claro/oscuro: clase `.dark` en <html> + localStorage["pena_dark_mode"].
// El evento `themeChanged` mantiene sincronizados todos los botones.

import { useValorSincronizado } from "@/shared/hooks/useEventoVentana";

export function esModoOscuro(): boolean {
  return typeof document !== "undefined" && document.documentElement.classList.contains("dark");
}

export function aplicarModoOscuro(oscuro: boolean) {
  const raiz = document.documentElement;
  raiz.classList.toggle("dark", oscuro);
  raiz.style.colorScheme = oscuro ? "dark" : "light";
  localStorage.setItem("pena_dark_mode", String(oscuro));
  window.dispatchEvent(new Event("themeChanged"));
}

export function useModoOscuro(): [boolean, () => void] {
  const oscuro = useValorSincronizado(esModoOscuro, ["themeChanged"]);
  return [oscuro, () => aplicarModoOscuro(!oscuro)];
}
