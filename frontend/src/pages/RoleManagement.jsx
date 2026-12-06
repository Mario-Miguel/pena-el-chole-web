import React, { useState } from "react";
import { useAuth } from "../components/auth/AuthContext";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Lock } from "lucide-react";
import { motion } from "framer-motion";
import HelpIcon from "../components/layout/HelpIcon";

// Paneles de cargo existentes
import PresidentPanel from "../components/roles/PresidentPanel";
import TreasurerPanel from "../components/roles/TreasurerPanel";
import SecretaryPanel from "../components/roles/SecretaryPanel";
import BoardMemberPanel from "../components/roles/BoardMemberPanel";
import BoardDashboard from "../components/roles/BoardDashboard";
import BudgetPanel from "../components/roles/BudgetPanel";
import PartnersManager from "../components/partners/PartnersManager";
import BirthdaysPanel from "../components/members/BirthdaysPanel";
import FeesContent from "../components/finance/FeesContent";

// Secretaría (documentos + actas)
import DocumentsContent from "../components/secretary/DocumentsContent";
import MeetingMinutesContent from "../components/secretary/MeetingMinutesContent";

// Nueva guía de obligaciones
import DutiesGuide from "../components/roles/DutiesGuide";
import RoleTools from "../components/roles/RoleTools";
import PollsContent from "../components/community/PollsContent";
import { Selector } from "@/shared/ui";

const CARGOS_PERMITIDOS = ["presidente", "vicepresidente", "secretario", "tesorero", "vocal"];

const INFO_CARGO = {
  presidente:     { titulo: "Presidente",     sub: "Acceso completo y representación legal", emoji: "👑" },
  vicepresidente: { titulo: "Vicepresidente",  sub: "Apoyo a presidencia y coordinación",     emoji: "🤝" },
  secretario:     { titulo: "Secretario",      sub: "Actas, censo, documentos y registro",    emoji: "📋" },
  tesorero:       { titulo: "Tesorero",         sub: "Finanzas, pagos y contabilidad",         emoji: "💰" },
  vocal:          { titulo: "Vocal",            sub: "Tareas, comisiones y organización",      emoji: "📣" },
};

// Tabs disponibles por cargo (simplificado, sin redundancias)
const TABS_POR_CARGO = {
  presidente: [
    { key: "panel",        label: "📊 Panel" },
    { key: "herramientas", label: "🛠️ Herramientas" },
    { key: "votaciones",   label: "🗳️ Votaciones" },
    { key: "cuotas",       label: "💳 Cuotas" },
    { key: "socios",       label: "👥 Socios" },
    { key: "documentos",   label: "📄 Documentos" },
    { key: "actas",        label: "📝 Actas" },
    { key: "obligaciones", label: "⚖️ Obligaciones" },
  ],
  vicepresidente: [
    { key: "panel",        label: "📊 Panel" },
    { key: "herramientas", label: "🛠️ Herramientas" },
    { key: "votaciones",   label: "🗳️ Votaciones" },
    { key: "cuotas",       label: "💳 Cuotas" },
    { key: "socios",       label: "👥 Socios" },
    { key: "documentos",   label: "📄 Documentos" },
    { key: "actas",        label: "📝 Actas" },
    { key: "obligaciones", label: "⚖️ Obligaciones" },
  ],
  secretario: [
    { key: "panel",        label: "📋 Panel" },
    { key: "herramientas", label: "🛠️ Herramientas" },
    { key: "votaciones",   label: "🗳️ Votaciones" },
    { key: "actas",        label: "📝 Actas" },
    { key: "documentos",   label: "📄 Documentos" },
    { key: "socios",       label: "👥 Socios" },
    { key: "obligaciones", label: "⚖️ Obligaciones" },
  ],
  tesorero: [
    { key: "panel",        label: "💰 Panel" },
    { key: "herramientas", label: "🛠️ Herramientas" },
    { key: "cuotas",       label: "💳 Cuotas" },
    { key: "documentos",   label: "📄 Documentos" },
    { key: "obligaciones", label: "⚖️ Obligaciones" },
  ],
  vocal: [
    { key: "panel",        label: "📣 Panel" },
    { key: "herramientas", label: "🛠️ Herramientas" },
    { key: "obligaciones", label: "⚖️ Obligaciones" },
  ],
};

export default function RoleManagementPage() {
  const { sesion } = useAuth();
  const cargo = sesion?.cargo;

  const [cargoAdmin, setCargoAdmin] = useState("presidente");
  const cargoEfectivo = sesion?.esAdmin ? cargoAdmin : cargo;
  const [tabActiva, setTabActiva] = useState("panel");

  if (!sesion?.esAdmin && (!cargoEfectivo || !CARGOS_PERMITIDOS.includes(cargoEfectivo))) {
    return (
      <div className="screen-loader flex-col gap-4 px-4">
        <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center">
          <Lock className="w-8 h-8 text-muted-foreground/50" />
        </div>
        <p className="text-muted-foreground font-semibold">Acceso restringido</p>
        <p className="muted-text text-center">Este panel es exclusivo para los cargos de la peña</p>
        <Link to={createPageUrl("Inicio")} className="link text-sm">Volver al inicio</Link>
      </div>
    );
  }

  const info = INFO_CARGO[cargoEfectivo] || INFO_CARGO["presidente"];
  const tabs = TABS_POR_CARGO[cargoEfectivo] || TABS_POR_CARGO["presidente"];

  // Reset tab si no existe en el nuevo cargo
  const tabDisponible = tabs.find(t => t.key === tabActiva) ? tabActiva : tabs[0]?.key || "panel";

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-start gap-4 mb-6"
      >
        <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center text-2xl flex-shrink-0">
          {info.emoji}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="headline text-2xl">
              Área de {info.titulo}
            </h1>
            <HelpIcon section="cargos" />
          </div>
          <p className="muted-text">{sesion?.nombre} · {info.sub}</p>
        </div>
      </motion.div>

      {/* Selector Admin */}
      {sesion?.esAdmin && (
        <div className="mb-5 bg-amber-50 border border-amber-200 rounded-2xl p-4">
          <p className="text-xs font-semibold text-amber-700 mb-2 uppercase tracking-wider">Vista Admin — cambiar cargo</p>
          <Selector
            value={cargoAdmin}
            onChange={e => { setCargoAdmin(e.target.value); setTabActiva("panel"); }}
            className="w-full border-amber-200 font-medium"
          >
            {CARGOS_PERMITIDOS.map(c => (
              <option key={c} value={c}>{INFO_CARGO[c].emoji} {INFO_CARGO[c].titulo}</option>
            ))}
          </Selector>
        </div>
      )}

      {/* Tabs del cargo */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 mb-5 scrollbar-none">
        {tabs.map(t => (
          <button
            key={t.key}
            onClick={() => setTabActiva(t.key)}
            className={`accionpx-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap ${
              tabDisponible === t.key
                ? "bg-primary text-white shadow-sm"
                : "bg-card border border-border text-muted-foreground hover:border-primary/30"
            } `}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Contenido por tab */}
      <motion.div
        key={`${cargoEfectivo}-${tabDisponible}`}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        {/* Tabs comunes a varios cargos */}
        {tabDisponible === "herramientas" && <RoleTools cargo={cargoEfectivo} />}
        {tabDisponible === "presupuesto" && <BudgetPanel />}
        {tabDisponible === "socios" && <PartnersManager />}
        {tabDisponible === "documentos" && <DocumentsContent puedeEditar={true} />}
        {tabDisponible === "actas" && <MeetingMinutesContent />}
        {tabDisponible === "obligaciones" && (
          <DutiesGuide cargoActivo={cargoEfectivo} />
        )}
        {tabDisponible === "cumpleanos" && (
          <BirthdaysPanel puedeEditar={sesion?.esAdmin || cargoEfectivo === "secretario" || cargoEfectivo === "presidente" || cargoEfectivo === "vicepresidente"} />
        )}
        {tabDisponible === "cuotas" && <FeesContent />}
        {tabDisponible === "votaciones" && <PollsContent />}

        {/* Paneles propios de cada cargo */}
        {tabDisponible === "panel" && (cargoEfectivo === "presidente" || cargoEfectivo === "vicepresidente") && (
          <BoardDashboard />
        )}
        {tabDisponible === "panel" && cargoEfectivo === "secretario" && <SecretaryPanel />}
        {tabDisponible === "panel" && cargoEfectivo === "tesorero" && <TreasurerPanel soloLectura={false} />}
        {tabDisponible === "panel" && cargoEfectivo === "vocal" && <BoardMemberPanel />}
      </motion.div>
    </div>
  );
}