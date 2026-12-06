import React, { useState, useEffect, useCallback } from "react";
import { api } from "@/api/client";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { ChevronDown, ChevronUp, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function BoardMemberPanel() {
  const [datos, setDatos] = useState(null);
  const [loading, setLoading] = useState(true);
  const [seccion, setSeccion] = useState("tareas");
  const [nuevaTarea, setNuevaTarea] = useState("");
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => {
    const [tareas, sugerencias, integrantes] = await Promise.all([
      api.entities.Tarea.list(),
      api.entities.Sugerencia.list("-created_date", 10),
      api.entities.Integrante.list(),
    ]);
    setDatos({ tareas, sugerencias, integrantes });
    setLoading(false);
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  if (loading) return <div className="flex justify-center py-10"><div className="spinner" /></div>;

  const { tareas, sugerencias, integrantes } = datos;
  const tareasPendientes = tareas.filter(t => !t.completada);
  const tareasCompletadas = tareas.filter(t => t.completada);

  const handleCompletarTarea = async (tarea) => {
    await api.entities.Tarea.update(tarea.id, {
      completada: !tarea.completada,
      fecha_completada: !tarea.completada ? new Date().toISOString() : null,
    });
    cargar();
  };

  const handleCrearTarea = async () => {
    if (!nuevaTarea.trim()) return;
    setGuardando(true);
    await api.entities.Tarea.create({ nombre: nuevaTarea.trim(), categoria: "otros", completada: false });
    setNuevaTarea("");
    setGuardando(false);
    cargar();
  };

  const SECCIONES = [
    { id: "tareas", label: "Tareas de la peña", emoji: "✅" },
    { id: "sugerencias", label: "Sugerencias recientes", emoji: "💡" },
  ];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="card p-4 text-center">
          <p className="headline text-2xl">{tareasPendientes.length}</p>
          <p className="hint">Tareas pendientes</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-black text-green-600">{tareasCompletadas.length}</p>
          <p className="hint">Tareas completadas</p>
        </div>
      </div>

      {SECCIONES.map(sec => (
        <div key={sec.id} className="card overflow-hidden">
          <button onClick={() => setSeccion(s => s === sec.id ? null : sec.id)} className="w-full flex items-center justify-between px-5 py-4 hover:bg-muted/50 transition-colors">
            <span className="font-bold text-foreground/80 flex items-center gap-2 text-sm"><span>{sec.emoji}</span> {sec.label}</span>
            {seccion === sec.id ? <ChevronUp className="w-4 h-4 text-muted-foreground/80" /> : <ChevronDown className="w-4 h-4 text-muted-foreground/80" />}
          </button>

          {seccion === sec.id && (
            <div className="px-5 pb-4 border-t border-border/40 pt-3 space-y-2">
              {sec.id === "tareas" && (
                <>
                  <div className="flex gap-2 mb-3">
                    <Input
                      value={nuevaTarea}
                      onChange={e => setNuevaTarea(e.target.value)}
                      placeholder="Nueva tarea..."
                      className="text-sm flex-1"
                      onKeyDown={e => e.key === "Enter" && handleCrearTarea()}
                    />
                    <Button onClick={handleCrearTarea} disabled={!nuevaTarea.trim() || guardando} size="icon" className="w-9 h-9 flex-shrink-0">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                  {tareasPendientes.map(t => (
                    <div key={t.id} className="flex items-center gap-3 py-1.5 border-b border-border/40 last:border-0">
                      <input type="checkbox" checked={t.completada} onChange={() => handleCompletarTarea(t)} className="accent-primary w-4 h-4 rounded" />
                      <span className="text-sm text-foreground/80 flex-1">{t.nombre}</span>
                      {t.categoria && <span className="text-xs text-muted-foreground/50 capitalize">{t.categoria}</span>}
                    </div>
                  ))}
                  {tareasPendientes.length === 0 && <p className="text-muted-foreground/50 text-sm">No hay tareas pendientes 🎉</p>}
                  <Link to={createPageUrl("ToDo")} className="link text-xs flex mt-2">Ver todas →</Link>
                </>
              )}
              {sec.id === "sugerencias" && (
                <>
                  {sugerencias.length === 0 && <p className="text-muted-foreground/50 text-sm">No hay sugerencias recientes</p>}
                  {sugerencias.slice(0, 5).map(s => (
                    <div key={s.id} className="py-2 border-b border-border/40 last:border-0">
                      <p className="text-sm text-foreground/80">{s.texto || s.contenido || s.mensaje || "Sin body-text"}</p>
                      <p className="hint mt-0.5">{s.autor_nombre || "Anónimo"}</p>
                    </div>
                  ))}
                  <Link to={createPageUrl("Sugerencias")} className="link text-xs flex mt-2">Ver todas →</Link>
                </>
              )}

            </div>
          )}
        </div>
      ))}
    </div>
  );
}