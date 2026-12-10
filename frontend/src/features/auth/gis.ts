// Google Identity Services (botón «Iniciar sesión con Google»).
//
// Se carga el script de Google solo cuando hace falta. El botón entrega un
// ID token (JWT firmado por Google, campo `credential`) que el frontend no
// interpreta: lo manda tal cual al backend, que es quien lo verifica.

interface CredentialResponse { credential: string }

interface GoogleId {
  initialize(opciones: {
    client_id: string;
    callback: (respuesta: CredentialResponse) => void;
    ux_mode?: "popup" | "redirect";
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
  }): void;
  renderButton(elemento: HTMLElement, opciones: Record<string, unknown>): void;
}

declare global {
  interface Window { google?: { accounts: { id: GoogleId } } }
}

const SCRIPT_URL = "https://accounts.google.com/gsi/client";
let cargando: Promise<GoogleId> | null = null;

/** Carga (una sola vez) el script de Google Identity Services. */
export function loadGoogleIdentity(): Promise<GoogleId> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  cargando ??= new Promise<GoogleId>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => window.google?.accounts?.id
      ? resolve(window.google.accounts.id)
      : reject(new Error("No se pudo cargar el acceso con Google"));
    script.onerror = () => {
      cargando = null;
      script.remove();
      reject(new Error("No se pudo cargar el acceso con Google"));
    };
    document.head.appendChild(script);
  });
  return cargando;
}

export type GoogleButtonText = "signin_with" | "continue_with" | "signup_with";

/**
 * Pinta el botón oficial de Google en `elemento`. Cada llamada vuelve a
 * inicializar la librería con su `onCredential` (solo hay un callback global,
 * así que vale el del último botón pintado).
 */
export async function renderGoogleButton(
  elemento: HTMLElement,
  clientId: string,
  onCredential: (credential: string) => void,
  texto: GoogleButtonText = "signin_with",
): Promise<void> {
  const gid = await loadGoogleIdentity();
  gid.initialize({
    client_id: clientId,
    callback: r => onCredential(r.credential),
    ux_mode: "popup",
    auto_select: false,
    cancel_on_tap_outside: true,
  });
  const oscuro = document.documentElement.classList.contains("dark");
  gid.renderButton(elemento, {
    type: "standard",
    theme: oscuro ? "filled_black" : "outline",
    size: "large",
    shape: "pill",
    text: texto,
    logo_alignment: "left",
    locale: "es",
    // Google admite entre 200 y 400 px
    width: Math.max(200, Math.min(400, Math.floor(elemento.clientWidth || 300))),
  });
}

