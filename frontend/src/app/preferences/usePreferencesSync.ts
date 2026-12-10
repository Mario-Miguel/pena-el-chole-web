// Engancha la sincronización de preferencias a la sesión. Lo monta Layout.tsx.

import { useEffect } from "react";
import type { Session } from "@/api/client";
import { ADMIN_ID } from "@/app/auth/AuthContext";
import {
  flushPreferences, refreshPreferences, restoreAdminPreferences, startPreferencesSync, stopPreferencesSync,
} from "./store";

export function usePreferencesSync(sesion: Session | null) {
  const integranteId = sesion?.integranteId ?? null;

  useEffect(() => {
    if (!integranteId) return;
    if (integranteId === ADMIN_ID) {
      // Las del admin solo viven en este navegador
      restoreAdminPreferences();
      return;
    }

    void startPreferencesSync(integranteId);
    const alCambiarVisibilidad = () => {
      if (document.visibilityState === "hidden") flushPreferences();
      else refreshPreferences(); // pudo cambiarlas en otro dispositivo
    };
    document.addEventListener("visibilitychange", alCambiarVisibilidad);
    window.addEventListener("pagehide", flushPreferences);
    return () => {
      document.removeEventListener("visibilitychange", alCambiarVisibilidad);
      window.removeEventListener("pagehide", flushPreferences);
      stopPreferencesSync();
    };
  }, [integranteId]);
}
