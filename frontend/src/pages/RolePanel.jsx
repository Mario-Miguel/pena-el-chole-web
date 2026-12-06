import React, { useState } from "react";
import { useAuth } from "../components/auth/AuthContext";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Lock } from "lucide-react";
import HelpIcon from "../components/layout/HelpIcon";
import PresidentPanel from "../components/roles/PresidentPanel";
import TreasurerPanel from "../components/roles/TreasurerPanel";
import SecretaryPanel from "../components/roles/SecretaryPanel";
import BoardMemberPanel from "../components/roles/BoardMemberPanel";
import BoardDashboard from "../components/roles/BoardDashboard";
import BudgetPanel from "../components/roles/BudgetPanel";
import PartnersManager from "../components/partners/PartnersManager";
import { Selector } from "@/shared/ui";

const CARGOS_PERMITIDOS = ["presidente", "vicepresidente", "secretario", "tesorero", "vocal"];

const INFO_CARGO = {
  presidente:     { titulo: "Área de Presidente",     sub: "Acceso completo",          emoji: "👑" },
  vicepresidente: { titulo: "Área de Vicepresidente", sub: "Apoyo a presidencia",       emoji: "🤝" },
  secretario:     { titulo: "Área de Secretario",     sub: "Actas, censo y registro",   emoji: "📋" },
  tesorero:       { titulo: "Área de Tesorero",        sub: "Finanzas y pagos",          emoji: "💰" },
  vocal:          { titulo: "Área de Vocal",           sub: "Tareas y organización",     emoji: "📣" },
};

export default function RolePanelPage() {
  const { sesion } = useAuth();
  const cargo = sesion?.cargo;

  // Admin puede cambiar de cargo con el selector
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

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="flex items-start gap-4 mb-8">
        <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center text-2xl flex-shrink-0">
          {info.emoji}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="headline text-3xl">
              {`Mi área de ${cargoEfectivo.charAt(0).toUpperCase() + cargoEfectivo.slice(1)}`}
            </h1>
            <HelpIcon section="cargos" />
          </div>
          <p className="muted-text">{sesion?.nombre} · <span className="capitalize">{info.sub}</span></p>
        </div>
      </div>

      {/* Selector de cargo — solo para Admin */}
      {sesion?.esAdmin && (
        <div className="mb-6 bg-amber-50 border border-amber-200 rounded-2xl p-4">
          <p className="text-xs font-semibold text-amber-700 mb-2 uppercase tracking-wider">Vista Admin — cambiar cargo</p>
          <Selector
            value={cargoAdmin}
            onChange={e => setCargoAdmin(e.target.value)}
            className="w-full border-amber-200 font-medium"
          >
            {CARGOS_PERMITIDOS.map(c => (
              <option key={c} value={c}>
                {INFO_CARGO[c].emoji} {INFO_CARGO[c].titulo}
              </option>
            ))}
          </Selector>
        </div>
      )}

      {/* Tabs para presidente/vicepresidente */}
      {(cargoEfectivo === "presidente" || cargoEfectivo === "vicepresidente") && (
        <>
          <div className="flex gap-2 mb-5 overflow-x-auto pb-1">
            {[
              { key: "dashboard",   label: "📊 Dashboard" },
              { key: "panel",       label: "📋 Panel" },
              { key: "presupuesto", label: "💰 Presupuesto" },
              { key: "socios",      label: "👥 Socios" },
            ].map(t => (
              <button
                key={t.key}
                onClick={() => setTabActiva(t.key)}
                className={`flex-shrink-0 flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${
                  tabActiva === t.key
                    ? "bg-primary text-white shadow-sm"
                    : "bg-card border border-border text-muted-foreground hover:border-primary/30"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          {tabActiva === "dashboard"   && <BoardDashboard />}
          {tabActiva === "panel"       && <PresidentPanel />}
          {tabActiva === "presupuesto" && <BudgetPanel />}
          {tabActiva === "socios"      && <PartnersManager />}
        </>
      )}
      {(cargoEfectivo === "tesorero" || cargoEfectivo === "secretario") && (
        <>
          <div className="flex gap-2 mb-5">
            {[
              { key: "panel",       label: cargoEfectivo === "tesorero" ? "💰 Panel" : "📋 Panel" },
              { key: "presupuesto", label: "💰 Presupuesto" },
              { key: "socios",      label: "👥 Socios" },
            ].map(t => (
              <button
                key={t.key}
                onClick={() => setTabActiva(t.key)}
                className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${
                  tabActiva === t.key
                    ? "bg-primary text-white shadow-sm"
                    : "bg-card border border-border text-muted-foreground hover:border-primary/30"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          {tabActiva === "panel" && cargoEfectivo === "tesorero" && <TreasurerPanel soloLectura={false} />}
          {tabActiva === "panel" && cargoEfectivo === "secretario" && <SecretaryPanel />}
          {tabActiva === "presupuesto" && <BudgetPanel />}
          {tabActiva === "socios"      && <PartnersManager />}
        </>
      )}
      {cargoEfectivo === "vocal" && <BoardMemberPanel />}
    </div>
  );
}