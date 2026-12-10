// Tipos del acceso. Los de Google viven en el cliente HTTP
// (src/api/client.d.ts) porque `Session` también los usa; aquí solo se
// re-exportan. Contrato: backend/API.md, «Auth» y «Google sign-in».

export type {
  GoogleLinkRequest, GoogleLinkStatus, GoogleLoginResult, GoogleUnlinked,
} from "@/api/client";

/** Cuenta del selector rápido del login (`GET /api/auth/usuarios`). */
export interface LoginUser {
  /** Id del integrante. */
  id: string;
  nombre: string;
  /** Lo que se escribe en «Usuario». */
  usuarioLogin: string;
}
