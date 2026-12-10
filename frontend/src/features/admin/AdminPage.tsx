import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity, Code, Database, Eye, MessageSquare, Settings, Shield, Trophy, Users, Wrench, type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/app/auth/AuthContext";
import { createPageUrl } from "@/utils";
import { EmptyState, Page, SegmentedControl } from "@/shared/ui";
import PartnersManager from "@/components/partners/PartnersManager";
import GamificationPanel from "@/components/admin/GamificationPanel";
import Backup from "@/components/admin/Backup";
import AppCode from "@/components/admin/AppCode";
import { cn } from "@/lib/utils";
import { AccessPanel } from "./components/AccessPanel";
import { SettingsTab } from "./components/SettingsTab";
import { CommunicationTab } from "./components/CommunicationTab";
import { ActivityTab } from "./components/ActivityTab";
import { ToolsTab } from "./components/ToolsTab";

type Pestana = "miembros" | "ajustes" | "comunicacion" | "actividad" | "logros" | "datos" | "codigo" | "herramientas";

const PESTANAS: { id: Pestana; label: string; icon: LucideIcon }[] = [
  { id: "miembros", label: "Miembros", icon: Users },
  { id: "ajustes", label: "Ajustes", icon: Settings },
  { id: "comunicacion", label: "Comunicación", icon: MessageSquare },
  { id: "actividad", label: "Actividad", icon: Activity },
  { id: "logros", label: "Logros", icon: Trophy },
  { id: "datos", label: "Datos", icon: Database },
  { id: "codigo", label: "Código", icon: Code },
  { id: "herramientas", label: "Herramientas", icon: Wrench },
];

/** Panel de administración. Solo para `esAdmin`; `soloLectura` lo ve sin poder tocar. */
export default function AdminPage() {
  const { sesion } = useAuth();
  const [pestana, setPestana] = useState<Pestana>("miembros");

  if (!sesion?.esAdmin) {
    return (
      <EmptyState
        icon={Shield}
        title="Acceso restringido al administrador"
        action={<Link to={createPageUrl("Inicio")} className="link text-sm">Volver al inicio</Link>}
        className="min-h-[60vh]"
      />
    );
  }

  const soloLectura = !!sesion.soloLectura;

  return (
    <Page title="Panel Admin" description="Gestión completa de la app" icon={Shield} help="admin" width="md">
      {soloLectura && (
        <div className="tone-warning mb-4 flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold">
          <Eye className="h-4 w-4 shrink-0" />
          <p>Modo solo lectura: puedes ver todo el contenido pero no modificar nada</p>
        </div>
      )}

      <nav className="-mx-4 mb-5 flex gap-1.5 overflow-x-auto px-4 pb-1 scrollbar-hide" aria-label="Secciones del panel">
        {PESTANAS.map(({ id, label, icon: Icono }) => (
          <button key={id} type="button" className="chip" aria-pressed={pestana === id} onClick={() => setPestana(id)}>
            <Icono className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </nav>

      <div className={cn(soloLectura && "pointer-events-none select-none")}>
        {pestana === "miembros" && <MembersTab />}
        {pestana === "ajustes" && <SettingsTab />}
        {pestana === "comunicacion" && <CommunicationTab />}
        {pestana === "actividad" && <ActivityTab />}
        {pestana === "logros" && <GamificationPanel sesion={sesion} />}
        {pestana === "datos" && <Backup sesion={sesion} />}
        {pestana === "codigo" && <AppCode />}
        {pestana === "herramientas" && <ToolsTab />}
      </div>
    </Page>
  );
}

type VistaMiembros = "accesos" | "socios";

const VISTAS_MIEMBROS = [
  { value: "accesos", label: "Accesos" },
  { value: "socios", label: "Socios y cuotas" },
] as const;

function MembersTab() {
  const [vista, setVista] = useState<VistaMiembros>("accesos");
  return (
    <div className="space-y-4">
      <SegmentedControl options={VISTAS_MIEMBROS} value={vista} onChange={setVista} fullWidth />
      {vista === "accesos" ? <AccessPanel /> : <PartnersManager />}
    </div>
  );
}
