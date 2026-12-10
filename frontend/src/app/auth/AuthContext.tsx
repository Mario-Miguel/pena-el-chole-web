// Sesión del usuario: quién ha entrado, login/logout y permisos básicos.
// El AuthProvider lo pone Layout.tsx alrededor de todas las páginas.

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, type GoogleLoginResult, type Session } from "@/api/client";
import { clearPreferencesOnLogout } from "@/app/preferences/store";

/** Usuario especial de administración; la contraseña la valida el backend. */
export const ADMIN_ID = "__admin__";

const SESION_KEY = "pena_sesion";

export interface AuthContextValue {
  sesion: Session | null;
  /** true hasta leer la sesión guardada en localStorage. */
  loading: boolean;
  /** Usuario y contraseña. Lanza ApiError con el mensaje del backend si fallan. */
  login(usuario: string, contrasena: string): Promise<Session>;
  /**
   * Con el ID token de Google. Si la cuenta no está vinculada no hay sesión:
   * devuelve `{ vinculada: false, ... }` para pedir la vinculación.
   */
  loginWithGoogle(credential: string): Promise<GoogleLoginResult>;
  logout(): void;
  /** Vuelve a leer la sesión del backend (p. ej. tras cambiar el avatar). */
  refreshSesion(): Promise<Session>;
  /** Admin, presidente o vicepresidente. */
  puedeConfigurar: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function leerSesionGuardada(): Session | null {
  const guardada = localStorage.getItem(SESION_KEY);
  if (!guardada || !api.auth.isAuthenticated()) {
    localStorage.removeItem(SESION_KEY);
    return null;
  }
  try {
    return JSON.parse(guardada) as Session;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [sesion, setSesion] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  const guardarSesion = useCallback((s: Session) => {
    setSesion(s);
    localStorage.setItem(SESION_KEY, JSON.stringify(s));
  }, []);

  useEffect(() => {
    setSesion(leerSesionGuardada());
    setLoading(false);
  }, []);

  const login = useCallback(async (usuario: string, contrasena: string) => {
    const s = await api.auth.login(usuario, contrasena);
    guardarSesion(s);
    return s;
  }, [guardarSesion]);

  const loginWithGoogle = useCallback(async (credential: string) => {
    const res = await api.auth.google.login(credential);
    if (res.vinculada) guardarSesion(res.sesion);
    return res;
  }, [guardarSesion]);

  const logout = useCallback(() => {
    // Antes de borrar el token: sube las preferencias pendientes
    clearPreferencesOnLogout(sesion?.integranteId === ADMIN_ID);
    api.auth.logout();
    setSesion(null);
    localStorage.removeItem(SESION_KEY);
  }, [sesion]);

  const refreshSesion = useCallback(async () => {
    const s = await api.auth.me();
    guardarSesion(s);
    return s;
  }, [guardarSesion]);

  const puedeConfigurar = !!sesion && (sesion.esAdmin || sesion.cargo === "presidente" || sesion.cargo === "vicepresidente");

  return (
    <AuthContext.Provider value={{ sesion, loading, login, loginWithGoogle, logout, refreshSesion, puedeConfigurar }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth se usa fuera de <AuthProvider>");
  return ctx;
}
