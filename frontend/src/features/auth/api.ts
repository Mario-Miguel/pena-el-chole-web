// Datos del acceso con Google (endpoints de `/api/auth/google`, no son una
// entidad genérica). El backend emite eventos SSE con `entity:
// "SolicitudGoogle"` cuando se crea, aprueba o rechaza una solicitud.

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { useRealtime } from "@/api/entities";

const claves = {
  config: ["auth-google", "config"] as const,
  solicitudes: ["auth-google", "solicitudes"] as const,
};

/** Client ID de Google (`null` si el backend no tiene el acceso con Google configurado). */
export function useGoogleClientId() {
  const consulta = useQuery({
    queryKey: claves.config,
    queryFn: () => api.auth.google.config(),
    staleTime: Infinity,
    retry: false,
  });
  return { clientId: consulta.data?.clientId ?? null, isLoading: consulta.isLoading };
}

/** Solicitudes pendientes de vincular una cuenta de Google (solo admins). */
export function useGoogleLinkRequests(enabled = true) {
  useRealtime("SolicitudGoogle", enabled);
  return useQuery({
    queryKey: claves.solicitudes,
    queryFn: () => api.auth.google.solicitudes(),
    enabled,
  });
}

/** Aprobar o rechazar una solicitud. Al aprobar cambian también las cuentas. */
export function useResolveGoogleLinkRequest() {
  const qc = useQueryClient();
  return useMutation<null, Error, { id: string; aprobar: boolean }>({
    mutationFn: ({ id, aprobar }) => (aprobar ? api.auth.google.aprobar(id) : api.auth.google.rechazar(id)),
    onSuccess: () => Promise.all([
      qc.invalidateQueries({ queryKey: claves.solicitudes }),
      qc.invalidateQueries({ queryKey: ["entidad", "SesionUsuario"] }),
    ]),
  });
}

/** Público: cuentas activas para el selector rápido del login. */
export function useLoginUsers() {
  return useQuery({
    queryKey: ["auth", "usuarios"] as const,
    queryFn: async () => {
      const usuarios = await api.auth.usuariosAcceso();
      return [...usuarios].sort((a, b) => a.nombre.localeCompare(b.nombre));
    },
    retry: false,
  });
}
