import { useMemo } from "react";
import { AppConfigs, useConfigValue } from "@/api/config";
import { useAuth } from "@/app/auth/AuthContext";
import { Switch } from "@/components/ui/switch";
import { notifyFailure } from "@/shared/lib/toasts";
import { ALL_PAGES, DISABLED_PAGES_CONFIG_KEY, UNDISABLEABLE } from "@/lib/menuConfig";
import { logAction } from "@/lib/auditLog";
import { cn } from "@/lib/utils";

interface MenuPage { page: string; label: string; emoji: string; fixedFirst?: boolean; fixedLast?: boolean }

const PAGINAS = (ALL_PAGES as MenuPage[]).filter(p => !p.fixedFirst && !p.fixedLast);

function leerDesactivadas(valor: string | undefined): string[] {
  try {
    const lista: unknown = valor ? JSON.parse(valor) : [];
    return Array.isArray(lista) ? lista.filter((p): p is string => typeof p === "string") : [];
  } catch {
    return [];
  }
}

/** Activa o desactiva secciones del menú para todos (AppConfig `menu_desactivado`). */
export function MenuPagesPanel() {
  const { sesion } = useAuth();
  const { data: filas = [], valor } = useConfigValue(DISABLED_PAGES_CONFIG_KEY);
  const crear = AppConfigs.useCreate();
  const actualizar = AppConfigs.useUpdate();
  const desactivadas = useMemo(() => leerDesactivadas(valor), [valor]);
  const guardando = crear.isPending || actualizar.isPending;

  const alternar = async (pagina: string) => {
    const desactivar = !desactivadas.includes(pagina);
    const nuevas = desactivar ? [...desactivadas, pagina] : desactivadas.filter(p => p !== pagina);
    const json = JSON.stringify(nuevas);
    try {
      const fila = filas[0];
      if (fila) await actualizar.mutateAsync({ id: fila.id, changes: { valor: json } });
      else await crear.mutateAsync({ clave: DISABLED_PAGES_CONFIG_KEY, valor: json });
      window.dispatchEvent(new Event("menuConfigChanged"));
      await logAction({
        accion: desactivar ? "eliminar" : "crear",
        entidad: "AppConfig",
        descripcion: `Sección "${pagina}" ${desactivar ? "desactivada" : "activada"} en el menú`,
        autorNombre: sesion?.nombre,
      });
    } catch (e) {
      notifyFailure(e, "No se pudo guardar el menú");
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="hint">Activa o desactiva secciones para todos los usuarios.</p>
        {guardando && <span className="hint animate-pulse">Guardando…</span>}
      </div>
      {PAGINAS.map(p => {
        const activa = !desactivadas.includes(p.page);
        const fija = UNDISABLEABLE.includes(p.page);
        return (
          <label key={p.page} className={cn("panel flex min-h-11 items-center gap-3 px-3 py-2", !activa && "opacity-50")}>
            <span className="text-sm">{p.emoji}</span>
            <span className="body-text flex-1">{p.label}</span>
            {fija
              ? <span className="hint italic">fijo</span>
              : <Switch checked={activa} disabled={guardando} onCheckedChange={() => void alternar(p.page)}
                  aria-label={`${activa ? "Desactivar" : "Activar"} ${p.label}`} />}
          </label>
        );
      })}
    </div>
  );
}
