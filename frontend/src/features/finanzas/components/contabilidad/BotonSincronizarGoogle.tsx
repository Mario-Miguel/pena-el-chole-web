import { useState } from "react";
import { Sheet } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/api/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { avisarError } from "@/shared/lib/avisos";

/**
 * Escribe ya el año en curso en la hoja de Google de la carpeta compartida.
 * El backend también la sincroniza solo (tras cada cambio y cada noche);
 * esto es para no esperar.
 */
export function BotonSincronizarGoogle() {
  const [sincronizando, setSincronizando] = useState(false);

  const sincronizar = async () => {
    setSincronizando(true);
    try {
      const { url } = await api.informes.sincronizarGoogleSheets();
      toast.success("Hoja de Google actualizada", {
        action: { label: "Abrir", onClick: () => window.open(url, "_blank", "noopener") },
      });
    } catch (e) {
      if (e instanceof ApiError && e.status === 503) {
        toast.info("La sincronización con Google Sheets no está activada en el servidor");
      } else {
        avisarError(e, "No se pudo actualizar la hoja de Google");
      }
    } finally {
      setSincronizando(false);
    }
  };

  return (
    <Button variant="outline" onClick={sincronizar} disabled={sincronizando}>
      <Sheet className={cn(sincronizando && "animate-pulse")} /> {sincronizando ? "Sincronizando..." : "Google Sheets"}
    </Button>
  );
}
