export const COLOR_KEY        = "app_color_primario";
export const COLOR_SEC_KEY    = "app_color_secundario";
export const NOMBRE_KEY       = "app_nombre";
export const LABELS_KEY       = "app_labels";
export const DEFAULT_COLOR     = "#630027";
export const DEFAULT_COLOR_SEC = "#C9A227";
export const DEFAULT_NOMBRE    = "Peña El Chole";

export function getStoredColor() {
  return localStorage.getItem(COLOR_KEY) || DEFAULT_COLOR;
}

export function getStoredColorSec() {
  return localStorage.getItem(COLOR_SEC_KEY) || DEFAULT_COLOR_SEC;
}

export function getStoredNombre() {
  return localStorage.getItem(NOMBRE_KEY) || DEFAULT_NOMBRE;
}

export function getStoredLabels() {
  try {
    return JSON.parse(localStorage.getItem(LABELS_KEY)) || {};
  } catch {
    return {};
  }
}

// "#630027" -> { h: 337, s: 100, l: 19 }
function hexAHsl(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec((hex || "").trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

// Escribe las variables del theme (--marca-h/s/l, --dorado-h/s/l) de index.css
function aplicarTokens(prefijo, hex) {
  const hsl = hexAHsl(hex);
  if (!hsl) return;
  const st = document.documentElement.style;
  st.setProperty(`--${prefijo}-h`, String(hsl.h));
  st.setProperty(`--${prefijo}-s`, `${hsl.s}%`);
  st.setProperty(`--${prefijo}-l`, `${hsl.l}%`);
}

export function applyAppColor(hex) {
  document.documentElement.style.setProperty("--app-primary", hex);
  aplicarTokens("marca", hex);
  localStorage.setItem(COLOR_KEY, hex);
}

export function applyAppColorSec(hex) {
  document.documentElement.style.setProperty("--app-secondary", hex);
  aplicarTokens("dorado", hex);
  localStorage.setItem(COLOR_SEC_KEY, hex);
}

export function applyAppNombre(nombre) {
  localStorage.setItem(NOMBRE_KEY, nombre);
  window.dispatchEvent(new CustomEvent("appNombreChanged", { detail: nombre }));
}

export function applyLabels(labels) {
  localStorage.setItem(LABELS_KEY, JSON.stringify(labels));
  window.dispatchEvent(new CustomEvent("appLabelsChanged", { detail: labels }));
}

export function initAppConfig() {
  document.documentElement.style.setProperty("--app-primary", getStoredColor());
  document.documentElement.style.setProperty("--app-secondary", getStoredColorSec());
  aplicarTokens("marca", getStoredColor());
  aplicarTokens("dorado", getStoredColorSec());
}

export async function syncAppConfigFromDB(api) {
  try {
    const data = await api.entities.AppConfig.list();
    const color = data.find(c => c.clave === COLOR_KEY);
    if (color) applyAppColor(color.valor);
    const colorSec = data.find(c => c.clave === COLOR_SEC_KEY);
    if (colorSec) applyAppColorSec(colorSec.valor);
    const nombre = data.find(c => c.clave === NOMBRE_KEY);
    if (nombre) applyAppNombre(nombre.valor);
    const labels = data.find(c => c.clave === LABELS_KEY);
    if (labels) {
      try { applyLabels(JSON.parse(labels.valor)); } catch {}
    }
  } catch {}
}
