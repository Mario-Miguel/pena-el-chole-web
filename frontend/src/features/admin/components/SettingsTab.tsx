import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { CollapsibleSection, SegmentedControl } from "@/shared/ui";
import GeneralSettings from "@/components/admin/GeneralSettings";
import AppSettings from "@/components/admin/AppSettings";
import PermissionsPanel from "@/components/admin/PermissionsPanel";
import { MenuPagesPanel } from "./MenuPagesPanel";

/** Ajustes de la app agrupados en secciones plegables. */
export function SettingsTab() {
  return (
    <div className="space-y-2">
      <CollapsibleSection title="General" icon={<span>⚙️</span>} defaultOpen>
        <div className="p-4"><GeneralSettings /></div>
      </CollapsibleSection>
      <CollapsibleSection title="Apariencia" icon={<span>🎨</span>}>
        <div className="p-4"><AppSettings /></div>
      </CollapsibleSection>
      <CollapsibleSection title="Menú" icon={<span>📋</span>}>
        <div className="p-4"><MenuPagesPanel /></div>
      </CollapsibleSection>
      <CollapsibleSection title="Privacidad" icon={<span>🔒</span>}>
        <div className="p-4"><AccessPrivacy /></div>
      </CollapsibleSection>
    </div>
  );
}

type Vista = "permisos" | "privacidad";

const VISTAS = [
  { value: "permisos", label: "Permisos por rol" },
  { value: "privacidad", label: "Privacidad" },
] as const;

function AccessPrivacy() {
  const [vista, setVista] = useState<Vista>("permisos");
  return (
    <div className="space-y-3">
      <SegmentedControl options={VISTAS} value={vista} onChange={setVista} fullWidth />
      {vista === "permisos" ? <PermissionsPanel /> : <PrivacyPanel />}
    </div>
  );
}

const MODULOS = [
  { id: "Cuentas", label: "Cuentas", emoji: "💰" },
  { id: "Cerveza", label: "La despensa de Simón", emoji: "🍺" },
  { id: "Calendario", label: "Calendario", emoji: "📅" },
  { id: "Almacen", label: "Almacén", emoji: "📦" },
  { id: "Resultados", label: "Resultados", emoji: "🏆" },
];

/**
 * Acceso público por sección. OJO: igual que antes de migrar, todavía no se
 * guarda en ningún sitio (no hay entidad ni endpoint para ello).
 */
function PrivacyPanel() {
  const [privados, setPrivados] = useState<Record<string, boolean>>({});
  const [guardado, setGuardado] = useState(false);

  const guardar = () => {
    setGuardado(true);
    setTimeout(() => setGuardado(false), 2000);
  };

  return (
    <div className="space-y-2">
      <p className="hint mb-3">Activa o desactiva el acceso público a cada sección.</p>
      {MODULOS.map(m => {
        const privado = !!privados[m.id];
        return (
          <label key={m.id} className="card flex min-h-11 items-center gap-3 px-3 py-2.5">
            <span>{m.emoji}</span>
            <span className="body-text flex-1">{m.label}</span>
            <span className={privado ? "hint" : "hint text-brand"}>{privado ? "Privado" : "Público"}</span>
            <Switch checked={!privado} onCheckedChange={v => setPrivados(p => ({ ...p, [m.id]: !v }))}
              aria-label={`Acceso público a ${m.label}`} />
          </label>
        );
      })}
      <Button className="mt-3 w-full" onClick={guardar}>
        {guardado ? "✓ Guardado" : "Guardar cambios"}
      </Button>
    </div>
  );
}
