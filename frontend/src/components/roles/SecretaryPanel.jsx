import React, { useState, useEffect, useCallback } from "react";
import { api } from "@/api/client";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { ChevronDown, ChevronUp } from "lucide-react";

export default function SecretaryPanel() {
  const [datos, setDatos] = useState(null);
  const [loading, setLoading] = useState(true);
  const [seccion, setSeccion] = useState("actas");

  const cargar = useCallback(async () => {
    const [integrantes, notifs, votaciones, tareas] = await Promise.all([
      api.entities.Integrante.list(),
      api.entities.Notificacion.list("-created_date", 10),
      api.entities.Votacion.list(),
      api.entities.Tarea.list(),
    ]);
    setDatos({ integrantes, notifs, votaciones, tareas });
    setLoading(false);
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  if (loading) return <div className="flex justify-center py-10"><div className="spinner" /></div>;

  const { integrantes, notifs, votaciones, tareas } = datos;
  const votacionesActivas = votaciones.filter(v => !v.completada);
  const votacionesCompletas = votaciones.filter(v => v.completada);
  const tareasPendientes = tareas.filter(t => !t.completada);
  const cargos = integrantes.filter(i => i.categoria === "cargos");
  const socios = integrantes.filter(i => i.categoria === "socios" || i.categoria === "contribuyentes");

  const SECCIONES = [
    { id: "actas", label: "Notificaciones recientes", emoji: "📋" },
    { id: "votaciones", label: "Votaciones", emoji: "🗳️" },
    { id: "integrantes", label: "Censo de integrantes", emoji: "👥" },
  ];

  return (
    <div className="space-y-3">
      {/* Resumen */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        {[
          { label: "Total integrantes", val: integrantes.length, emoji: "👥" },
          { label: "Votaciones activas", val: votacionesActivas.length, emoji: "🗳️" },
          { label: "Tareas pendientes", val: tareasPendientes.length, emoji: "✅" },
          { label: "Notifs. recientes", val: notifs.length, emoji: "🔔" },
        ].map(c => (
          <div key={c.label} className="card p-4 text-center">
            <p className="text-2xl mb-1">{c.emoji}</p>
            <p className="headline text-xl">{c.val}</p>
            <p className="hint">{c.label}</p>
          </div>
        ))}
      </div>

      {SECCIONES.map(sec => (
        <div key={sec.id} className="card overflow-hidden">
          <button
            onClick={() => setSeccion(s => s === sec.id ? null : sec.id)}
            className="w-full flex items-center justify-between px-5 py-4 hover:bg-muted/50 transition-colors"
          >
            <span className="font-bold text-foreground/80 flex items-center gap-2 text-sm">
              <span>{sec.emoji}</span> {sec.label}
            </span>
            {seccion === sec.id ? <ChevronUp className="w-4 h-4 text-muted-foreground/80" /> : <ChevronDown className="w-4 h-4 text-muted-foreground/80" />}
          </button>

          {seccion === sec.id && (
            <div className="px-5 pb-4 border-t border-border/40 pt-3">
              {sec.id === "actas" && (
                <div className="space-y-2">
                  <p className="hint mb-2">Últimas notificaciones publicadas</p>
                  {notifs.length === 0 && <p className="text-muted-foreground/50 text-sm">No hay notificaciones recientes</p>}
                  {notifs.map(n => (
                    <div key={n.id} className="py-2 border-b border-border/40 last:border-0">
                      <p className="text-sm font-semibold text-foreground/80">{n.titulo}</p>
                      {n.mensaje && <p className="hint mt-0.5 line-clamp-2">{n.mensaje}</p>}
                    </div>
                  ))}
                  <Link to={createPageUrl("Notificaciones")} className="link text-xs mt-2 flex">
                    Gestionar notificaciones →
                  </Link>
                </div>
              )}
              {sec.id === "votaciones" && (
                <div className="space-y-1.5">
                  {votacionesActivas.map(v => (
                    <div key={v.id} className="text-sm text-foreground/70 py-1.5 border-b border-border/40 last:border-0">
                      <span className="font-medium">{v.tema}</span>
                    </div>
                  ))}
                  {votacionesActivas.length === 0 && <p className="text-muted-foreground/50 text-sm">No hay votaciones activas</p>}
                  <p className="hint mt-1">Completadas: {votacionesCompletas.length}</p>
                  <Link to={createPageUrl("Comunidad")} className="link text-xs mt-1 flex">Gestionar votaciones →</Link>
                </div>
              )}
              {sec.id === "integrantes" && (
                <div className="space-y-3">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground/80 uppercase tracking-wider mb-2">Junta directiva</p>
                    {cargos.map(i => (
                      <div key={i.id} className="flex items-center justify-between py-1.5 border-b border-border/40 last:border-0">
                        <span className="text-sm font-medium text-foreground/80">{i.nombre}</span>
                        <span className="text-xs text-brand capitalize font-semibold">{i.cargo}</span>
                      </div>
                    ))}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground/80 uppercase tracking-wider mb-2">
                      Socios y contribuyentes ({socios.length})
                    </p>
                    {socios.slice(0, 8).map(i => (
                      <div key={i.id} className="flex items-center justify-between py-1.5 border-b border-border/40 last:border-0">
                        <span className="text-sm text-foreground/80">{i.nombre}</span>
                        <span className="hint capitalize">{i.categoria?.replace("_", " ")}</span>
                      </div>
                    ))}
                    {socios.length > 8 && <p className="hint mt-1">...y {socios.length - 8} más</p>}
                  </div>
                  <Link to={createPageUrl("Integrantes")} className="link text-xs mt-1 flex">
                    Ver censo completo →
                  </Link>
                </div>
              )}

            </div>
          )}
        </div>
      ))}
    </div>
  );
}