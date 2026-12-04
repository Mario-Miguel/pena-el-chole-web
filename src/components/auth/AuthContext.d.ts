import type { ReactNode } from "react";
import type { Sesion } from "@/api/client";

export interface AuthValue {
  sesion: Sesion | null;
  loading: boolean;
  login(usuario: string, contrasena: string): Promise<Sesion>;
  logout(): void;
  refreshSesion(): Promise<void>;
  /** Admin, presidente o vicepresidente. */
  puedeConfigurar: boolean;
}

export declare function AuthProvider(props: { children: ReactNode }): JSX.Element;
export declare function useAuth(): AuthValue;
export declare const ADMIN_ID: "__admin__";
