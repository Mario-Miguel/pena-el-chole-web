import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Lock, Unlock } from "lucide-react";

const OPCIONES = [
  { key: "cuentas",    label: "Cuentas",    emoji: "💰" },
  { key: "cerveza",    label: "Cerveza",    emoji: "🍺" },
  { key: "calendario", label: "Calendario", emoji: "📅" },
  { key: "almacen",    label: "Almacén",    emoji: "📦" },
  { key: "resultados", label: "Resultados", emoji: "🏆" },
];

export default function PrivacyOptions() {
  const [privado, setPrivado] = useState({ cuentas: true, cerveza: false, calendario: true, almacen: false, resultados: false });
  const [guardado, setGuardado] = useState(false);

  const handleToggle = (key) => {
    setPrivado(prev => ({ ...prev, [key]: !prev[key] }));
    setGuardado(false);
  };

  const handleGuardar = () => {
    console.log("Configuración de Privacidad Guardada", privado);
    setGuardado(true);
    setTimeout(() => setGuardado(false), 2500);
  };

  return (
    <div className="space-y-4">
      <p className="muted-text mb-2">Marca las secciones que deben ser privadas (solo visibles para miembros con acceso).</p>
      {OPCIONES.map(({ key, label, emoji }) => (
        <div key={key} className="card p-4 flex items-center gap-4">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-lg ${privado[key] ? "bg-primary/10" : "bg-muted"}`}>
            {emoji}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground/80">{label}</p>
            <p className="hint">{privado[key] ? "Privado — solo miembros" : "Público — todos pueden ver"}</p>
          </div>
          <button
            onClick={() => handleToggle(key)}
            className={`before:absolute before:-inset-y-[8px] before:inset-x-0 before:content-[''] relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${privado[key] ? "bg-primary" : "bg-muted-foreground/20"}`}
          >
            <span className={`inline-block h-4 w-4 transform rounded-full bg-card shadow transition-transform ${privado[key] ? "translate-x-6" : "translate-x-1"}`} />
          </button>
        </div>
      ))}
      <div className="flex items-center gap-3 pt-2">
        <Button onClick={handleGuardar}>
          Guardar cambios
        </Button>
        {guardado && <span className="text-sm text-green-600 font-medium">✓ Guardado</span>}
      </div>
    </div>
  );
}