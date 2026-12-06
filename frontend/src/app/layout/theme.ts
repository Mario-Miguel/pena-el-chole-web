// Modo claro/oscuro: clase `.dark` en <html> + localStorage["pena_dark_mode"].
// El evento `themeChanged` mantiene sincronizados todos los botones.

import { useSyncedValue } from "@/shared/hooks/useWindowEvent";

export function isDarkMode(): boolean {
  return typeof document !== "undefined" && document.documentElement.classList.contains("dark");
}

export function applyDarkMode(oscuro: boolean) {
  const raiz = document.documentElement;
  raiz.classList.toggle("dark", oscuro);
  raiz.style.colorScheme = oscuro ? "dark" : "light";
  localStorage.setItem("pena_dark_mode", String(oscuro));
  window.dispatchEvent(new Event("themeChanged"));
}

export function useDarkMode(): [boolean, () => void] {
  const oscuro = useSyncedValue(isDarkMode, ["themeChanged"]);
  return [oscuro, () => applyDarkMode(!oscuro)];
}
