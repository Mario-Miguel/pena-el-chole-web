// Preferencias de interfaz sincronizadas con el backend (/auth/preferencias).
//
// localStorage sigue siendo donde la app las lee (de forma síncrona, como
// siempre); este módulo lo mantiene igual que el servidor:
// - al entrar (y al volver a la pestaña) se descargan y se escriben en localStorage;
// - cada cambio hecho con writePreference() se sube, agrupado, al poco rato.
// Solo se sincronizan las claves de isSyncedKey(); el resto son del dispositivo.
// El admin no tiene preferencias en el servidor: las suyas se quedan en local.

import { api, ApiError, type UserPreferences } from "@/api/client";

/** Evento de `window` cuando las preferencias cambian por la sincronización. */
export const PREFERENCES_SYNCED = "preferencesSynced";

/** Eventos que ya escuchan los lectores de cada preferencia. */
const EVENTOS_A_AVISAR = ["uiPrefChanged", "bottomNavUpdated", "drawerAppsChanged", "menuOrderChanged", PREFERENCES_SYNCED];

/** Copia de las preferencias del admin mientras otro usuario usa el navegador. */
const CLAVE_COPIA_ADMIN = "pena_prefs_admin";
const RETRASO_SUBIDA_MS = 1500;

/** Preferencias que siguen al usuario entre dispositivos. */
const CLAVES_SINCRONIZADAS = new Set([
  "pena_widgets_activos_v2",
  "pena_widgets_orden_v2",
  "pena_bottom_nav",
  "pena_drawer_apps_v1",
  "pena_drawer_apps_conocidas",
  "pena_menu_order",
  "pena_cuenta_fijada",
  "tickets_carpetas_v1",
]);
/** Interruptores de Ajustes (cabecera, burbujas...). */
const PREFIJOS_SINCRONIZADOS = ["pena_show_", "pena_burbuja_"];

export function isSyncedKey(clave: string): boolean {
  return CLAVES_SINCRONIZADAS.has(clave) || PREFIJOS_SINCRONIZADOS.some(p => clave.startsWith(p));
}

// ── Estado del módulo ────────────────────────────────────────────────────

/** Integrante cuyas preferencias se sincronizan; null = no se sube nada. */
let integranteActual: string | null = null;
let temporizador: ReturnType<typeof setTimeout> | null = null;
/** Hay cambios locales sin subir (pendientes o porque falló la subida). */
let pendiente = false;
/** updatedDate de lo último que se leyó o escribió en el servidor. */
let ultimaVersion: string | null = null;

// ── localStorage ⇄ documento JSON ────────────────────────────────────────

/** En el servidor van los valores interpretados ("true" → true, "[...]" → array). */
function decodificar(crudo: string): unknown {
  try {
    return JSON.parse(crudo);
  } catch {
    return crudo; // texto normal, p. ej. el id de la cuenta atrás fijada
  }
}

function codificar(valor: unknown): string {
  return typeof valor === "string" ? valor : JSON.stringify(valor);
}

function clavesGuardadas(): string[] {
  const claves: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const clave = localStorage.key(i);
    if (clave && isSyncedKey(clave)) claves.push(clave);
  }
  return claves;
}

function documentoLocal(): Record<string, unknown> {
  const doc: Record<string, unknown> = {};
  for (const clave of clavesGuardadas()) {
    const crudo = localStorage.getItem(clave);
    if (crudo !== null) doc[clave] = decodificar(crudo);
  }
  return doc;
}

/** Deja en localStorage exactamente `doc` (para las claves sincronizadas) y avisa si algo cambió. */
function aplicarDocumento(doc: Record<string, unknown>) {
  let cambios = false;
  for (const clave of clavesGuardadas()) {
    if (!(clave in doc)) {
      localStorage.removeItem(clave);
      cambios = true;
    }
  }
  for (const [clave, valor] of Object.entries(doc)) {
    if (!isSyncedKey(clave)) continue;
    const crudo = codificar(valor);
    if (localStorage.getItem(clave) !== crudo) {
      localStorage.setItem(clave, crudo);
      cambios = true;
    }
  }
  if (cambios) avisar();
}

function avisar() {
  EVENTOS_A_AVISAR.forEach(e => window.dispatchEvent(new Event(e)));
}

// ── Escritura ────────────────────────────────────────────────────────────

/**
 * Guarda una preferencia (null la borra). Úsalo en lugar de
 * localStorage.setItem para que se suba al servidor si es sincronizada.
 */
export function writePreference(clave: string, valor: string | null) {
  if (valor === null) localStorage.removeItem(clave);
  else localStorage.setItem(clave, valor);
  if (integranteActual && isSyncedKey(clave)) programarSubida();
}

function programarSubida() {
  pendiente = true;
  if (temporizador) clearTimeout(temporizador);
  temporizador = setTimeout(() => void subir(), RETRASO_SUBIDA_MS);
}

async function subir(keepalive = false) {
  if (temporizador) clearTimeout(temporizador);
  temporizador = null;
  if (!integranteActual) return;
  // Hasta el primer await todo es síncrono: el token y el cuerpo se toman ya,
  // así que funciona aunque justo después se cierre la sesión.
  const peticion = api.auth.preferences.save(documentoLocal(), { keepalive });
  pendiente = false;
  try {
    const res = await peticion;
    ultimaVersion = res?.updatedDate ?? null;
  } catch {
    pendiente = true; // se reintenta con el próximo cambio o al volver a la pestaña
  }
}

/** Sube ya lo pendiente (al ocultar la pestaña o al cerrar sesión). */
export function flushPreferences() {
  if (pendiente) void subir(true);
}

// ── Lectura ──────────────────────────────────────────────────────────────

async function descargar() {
  const integrante = integranteActual;
  if (!integrante) return;
  if (pendiente) {
    // Lo local es más nuevo que lo del servidor
    await subir();
    return;
  }

  let res: UserPreferences | null;
  try {
    res = await api.auth.preferences.get();
  } catch (e) {
    if (!(e instanceof ApiError && e.status === 404)) return; // sin conexión, etc.: se queda lo local
    res = null;
  }
  // Mientras llegaba la respuesta pudo cambiar el usuario o hacerse un cambio local
  if (integranteActual !== integrante || pendiente) return;

  const doc = res?.data ?? {};
  if (Object.keys(doc).length === 0) {
    // Primera vez: se sube lo que ya tenía este navegador, para no perderlo
    if (clavesGuardadas().length > 0) await subir();
    return;
  }
  if (res?.updatedDate && res.updatedDate === ultimaVersion) return;
  ultimaVersion = res?.updatedDate ?? null;
  aplicarDocumento(doc);
}

// ── Ciclo de vida (lo usa usePreferencesSync y AuthContext) ──────────────

export function startPreferencesSync(integranteId: string): Promise<void> {
  integranteActual = integranteId;
  ultimaVersion = null;
  return descargar();
}

/** Vuelve a leer del servidor (p. ej. al volver a la pestaña). */
export function refreshPreferences() {
  void descargar();
}

export function stopPreferencesSync() {
  flushPreferences();
  integranteActual = null;
  ultimaVersion = null;
}

/**
 * Al cerrar sesión: sube lo pendiente y quita las preferencias del navegador
 * para que el siguiente usuario no las herede. Las del admin no están en el
 * servidor, así que se apartan para devolvérselas cuando vuelva a entrar.
 */
export function clearPreferencesOnLogout(esAdmin: boolean) {
  flushPreferences();
  if (esAdmin) localStorage.setItem(CLAVE_COPIA_ADMIN, JSON.stringify(documentoLocal()));
  integranteActual = null;
  pendiente = false;
  ultimaVersion = null;
  clavesGuardadas().forEach(clave => localStorage.removeItem(clave));
  avisar();
}

/** Devuelve al admin las preferencias que se apartaron al cerrar su sesión. */
export function restoreAdminPreferences() {
  const crudo = localStorage.getItem(CLAVE_COPIA_ADMIN);
  if (!crudo) return;
  localStorage.removeItem(CLAVE_COPIA_ADMIN);
  try {
    const doc: unknown = JSON.parse(crudo);
    if (doc && typeof doc === "object" && !Array.isArray(doc)) aplicarDocumento(doc as Record<string, unknown>);
  } catch {
    // copia estropeada: el admin empieza con los valores por defecto
  }
}
