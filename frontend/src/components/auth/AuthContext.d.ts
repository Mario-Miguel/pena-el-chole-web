import type { ReactNode } from "react";
import type { Session } from "@/api/client";

export interface AuthValue {
  sesion: Session | null;
  loading: boolean;
  login(usuario: string, contrasena: string): Promise<Session>;
  logout(): void;
  refreshSesion(): Promise<void>;
  /** Admin, presidente o vicepresidente. */
  puedeConfigurar: boolean;
}

export declare function AuthProvider(props: { children: ReactNode }): JSX.Element;
export declare function useAuth(): AuthValue;
export declare const ADMIN_ID: "__admin__";
