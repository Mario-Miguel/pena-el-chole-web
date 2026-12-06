import React, { useState, useEffect } from "react";
import { api } from "@/api/client";
import { ChevronDown, ChevronUp } from "lucide-react";
import { logAction } from "../../lib/auditLog";
import {
  applyAppColor, applyAppColorSec, applyAppName, applyLabels,
  getStoredColor, getStoredColorSec, getStoredName, getStoredLabels,
  COLOR_KEY, COLOR_SEC_KEY, NAME_KEY, LABELS_KEY,
  DEFAULT_COLOR, DEFAULT_COLOR_SEC, DEFAULT_NAME
} from "../../lib/appConfig";
import { ALL_PAGES } from "../../lib/menuConfig";

export default function AppSettings() {
  const [colorPrimario, setColorPrimario] = useState(getStoredColor);
  const [colorSecundario, setColorSecundario] = useState(getStoredColorSec);
  const [nombreApp, setNombreApp]         = useState(getStoredName);
  const [labels, setLabels]               = useState(getStoredLabels);
  const [guardando, setGuardando]         = useState(false);
  const [guardado, setGuardado]           = useState(false);
  const [configs, setConfigs]             = useState([]);
  const [showLabels, setShowLabels]       = useState(false);

  useEffect(() => {
    api.entities.AppConfig.list().then(data => {
      setConfigs(data);
      const color    = data.find(c => c.clave === COLOR_KEY);
      const colorSec = data.find(c => c.clave === COLOR_SEC_KEY);
      const nombre   = data.find(c => c.clave === NAME_KEY);
      const lbls     = data.find(c => c.clave === LABELS_KEY);
      if (color)    { setColorPrimario(color.valor); applyAppColor(color.valor); }
      if (colorSec) { setColorSecundario(colorSec.valor); applyAppColorSec(colorSec.valor); }
      if (nombre)   { setNombreApp(nombre.valor); applyAppName(nombre.valor); }
      if (lbls)     { try { const parsed = JSON.parse(lbls.valor); setLabels(parsed); applyLabels(parsed); } catch {} }
    });
  }, []);

  const handleColorChange = (hex) => {
    setColorPrimario(hex);
    applyAppColor(hex);
  };

  const handleColorSecChange = (hex) => {
    setColorSecundario(hex);
    applyAppColorSec(hex);
  };

  const handleNombreChange = (val) => {
    setNombreApp(val);
    applyAppName(val);
  };

  const handleLabelChange = (page, val) => {
    const updated = { ...labels, [page]: val };
    setLabels(updated);
    applyLabels(updated);
  };

  const upsert = async (clave, valor) => {
    const existing = configs.find(c => c.clave === clave);
    if (existing) {
      return api.entities.AppConfig.update(existing.id, { valor });
    } else {
      return api.entities.AppConfig.create({ clave, valor });
    }
  };

  const handleGuardar = async () => {
    setGuardando(true);
    await Promise.all([
      upsert(COLOR_KEY, colorPrimario),
      upsert(COLOR_SEC_KEY, colorSecundario),
      upsert(NAME_KEY, nombreApp),
      upsert(LABELS_KEY, JSON.stringify(labels)),
    ]);
    const data = await api.entities.AppConfig.list();
    setConfigs(data);
    setGuardando(false);
    setGuardado(true);
    await logAction({ accion: "editar", entidad: "AppConfig", descripcion: `Ajustes de la app actualizados (color, nombre, labels)` });
    setTimeout(() => setGuardado(false), 2500);
  };

  const handleRestablecer = () => {
    setColorPrimario(DEFAULT_COLOR);
    applyAppColor(DEFAULT_COLOR);
  };

  const handleRestablecerNombre = () => {
    setNombreApp(DEFAULT_NAME);
    applyAppName(DEFAULT_NAME);
  };

  const handleRestablecerLabels = () => {
    const reset = {};
    setLabels(reset);
    applyLabels(reset);
  };

  return (
    <div className="space-y-5">
      <p className="hint">Los cambios se aplican al instante para ti y se guardan para todos al pulsar "Guardar".</p>

      {/* Color primario */}
      <div className="card p-4 space-y-3">
        <p className="text-sm font-bold text-foreground/80">Color primario</p>
        <div className="flex items-center gap-4">
          <input
            type="color"
            value={colorPrimario}
            onChange={e => handleColorChange(e.target.value)}
            className="w-12 h-12 rounded-xl border border-border cursor-pointer p-1 flex-shrink-0"
          />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-mono text-foreground/70">{colorPrimario}</p>
            <p className="hint">Color de la cabecera, botones y acentos</p>
          </div>
          <button onClick={handleRestablecer} className="text-xs text-muted-foreground/80 hover:text-red-500 underline flex-shrink-0 min-h-9">
            Restablecer
          </button>
        </div>
        {/* Previsualización */}
        <div className="flex gap-2 pt-1">
          {[colorPrimario, colorPrimario + "cc", colorPrimario + "66", colorPrimario + "22"].map((c, i) => (
            <div key={i} className="h-6 flex-1 rounded-lg" style={{ backgroundColor: c }} />
          ))}
        </div>
      </div>

      {/* Color secundario */}
      <div className="card p-4 space-y-3">
        <p className="text-sm font-bold text-foreground/80">Color secundario / acento</p>
        <div className="flex items-center gap-4">
          <input
            type="color"
            value={colorSecundario}
            onChange={e => handleColorSecChange(e.target.value)}
            className="w-12 h-12 rounded-xl border border-border cursor-pointer p-1 flex-shrink-0"
          />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-mono text-foreground/70">{colorSecundario}</p>
            <p className="hint">Color de acento secundario (badges, destacados)</p>
          </div>
          <button onClick={() => handleColorSecChange(DEFAULT_COLOR_SEC)} className="text-xs text-muted-foreground/80 hover:text-red-500 underline flex-shrink-0 min-h-9">
            Restablecer
          </button>
        </div>
        <div className="flex gap-2 pt-1">
          {[colorSecundario, colorSecundario + "cc", colorSecundario + "66", colorSecundario + "22"].map((c, i) => (
            <div key={i} className="h-6 flex-1 rounded-lg" style={{ backgroundColor: c }} />
          ))}
        </div>
      </div>

      {/* Nombre de la app */}
      <div className="card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-bold text-foreground/80">Nombre de la aplicación</p>
          <button onClick={handleRestablecerNombre} className="text-xs text-muted-foreground/80 hover:text-red-500 underline min-h-9">
            Restablecer
          </button>
        </div>
        <input
          type="text"
          value={nombreApp}
          onChange={e => handleNombreChange(e.target.value)}
          className="control focus:border-gray-400"
          placeholder="Nombre de la peña"
          maxLength={40}
        />
        <p className="hint">Aparece en la cabecera de la app (cambio instantáneo)</p>
      </div>

      {/* Nombres de secciones */}
      <div className="card p-4 space-y-3">
        <button
          onClick={() => setShowLabels(v => !v)}
          className="w-full flex items-center justify-between min-h-9"
        >
          <p className="text-sm font-bold text-foreground/80">Nombres de las secciones</p>
          <div className="flex items-center gap-2">
            <span className="hint">Personaliza los nombres del menú</span>
            {showLabels ? <ChevronUp className="w-4 h-4 text-muted-foreground/80" /> : <ChevronDown className="w-4 h-4 text-muted-foreground/80" />}
          </div>
        </button>

        {showLabels && (
          <div className="space-y-2 pt-2">
            <div className="flex justify-end mb-2">
              <button onClick={handleRestablecerLabels} className="text-xs text-muted-foreground/80 hover:text-red-500 underline min-h-9">
                Restablecer todos
              </button>
            </div>
            {ALL_PAGES.map(p => (
              <div key={p.page} className="flex items-center gap-3">
                <span className="w-6 text-center text-base flex-shrink-0">{p.emoji}</span>
                <span className="hint w-24 flex-shrink-0 truncate">{p.label}</span>
                <input
                  type="text"
                  value={labels[p.page] ?? ""}
                  onChange={e => handleLabelChange(p.page, e.target.value)}
                  placeholder={p.label}
                  maxLength={30}
                  className="flex-1 border border-border rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:border-gray-400"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Botón guardar */}
      <button
        onClick={handleGuardar}
        disabled={guardando}
        className="w-full py-3 rounded-2xl font-bold text-sm text-white transition-colors disabled:opacity-60"
        style={{ backgroundColor: colorPrimario }}
      >
        {guardando ? "Guardando…" : guardado ? "✓ Cambios guardados" : "Guardar cambios"}
      </button>
    </div>
  );
}