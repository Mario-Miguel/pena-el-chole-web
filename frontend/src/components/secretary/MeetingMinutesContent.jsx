import { withBackend } from "@/components/shared/UnderConstruction";
import React, { useState, useEffect } from "react";
import { api } from "@/api/client";
import { useAuth } from "@/app/auth/AuthContext";
import { Plus, CheckSquare, Square, Trash2, ChevronDown, ChevronUp, Check, Pencil, FolderOpen } from "lucide-react";
import ConfirmDialog from "../ConfirmDialog";
import MinutesTasksPanel from "./MinutesTasksPanel";
import { notifyNewMinutes } from "../../lib/notifications";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";

function ActasReunionContent() {
  const { sesion } = useAuth();
  const puedeEditar = sesion?.esAdmin || sesion?.cargo === "presidente" || sesion?.cargo === "secretario" || sesion?.cargo === "vicepresidente";
  const [actas, setActas] = useState([]);
  const [integrantes, setIntegrantes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [expandida, setExpandida] = useState(null);
  const [asistentesSeleccionados, setAsistentesSeleccionados] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [editDropdownOpen, setEditDropdownOpen] = useState(false);
  const [editandoId, setEditandoId] = useState(null);
  const [editAsistentes, setEditAsistentes] = useState([]);
  const [editForm, setEditForm] = useState({});
  const [carpetaFiltro, setCarpetaFiltro] = useState("");
  const [confirmEliminar, setConfirmEliminar] = useState(null);
  const [form, setForm] = useState({
    fecha: new Date().toISOString().split("T")[0],
    carpeta: "", asistentes: "", puntos: "", acuerdos: "", tareas_derivadas: "", firmada: false,
  });

  const cargar = async () => {
    const [data, ints] = await Promise.all([
      api.entities.ActaReunion.list("-fecha"),
      api.entities.Integrante.list(),
    ]);
    setActas(data);
    setIntegrantes(ints.sort((a, b) => a.nombre.localeCompare(b.nombre)));
    setLoading(false);
  };

  useEffect(() => { cargar(); }, []);

  const toggleAsistente = (nombre) =>
    setAsistentesSeleccionados(prev => prev.includes(nombre) ? prev.filter(n => n !== nombre) : [...prev, nombre]);

  const toggleEditAsistente = (nombre) =>
    setEditAsistentes(prev => prev.includes(nombre) ? prev.filter(n => n !== nombre) : [...prev, nombre]);

  const iniciarEdicion = (acta) => {
    setEditandoId(acta.id);
    setEditForm({ fecha: acta.fecha || "", carpeta: acta.carpeta || "", puntos: acta.puntos || "", acuerdos: acta.acuerdos || "", tareas_derivadas: acta.tareas_derivadas || "" });
    setEditAsistentes(acta.asistentes ? acta.asistentes.split(", ").map(s => s.trim()).filter(Boolean) : []);
    setExpandida(acta.id);
  };

  const guardarEdicion = async () => {
    await api.entities.ActaReunion.update(editandoId, { ...editForm, asistentes: editAsistentes.join(", ") });
    setEditandoId(null);
    cargar();
  };

  const guardar = async () => {
    if (!form.fecha || !form.puntos) return;
    await api.entities.ActaReunion.create({ ...form, asistentes: asistentesSeleccionados.join(", ") });
    notifyNewMinutes(form.fecha, form.puntos);
    setForm({ fecha: new Date().toISOString().split("T")[0], asistentes: "", puntos: "", acuerdos: "", tareas_derivadas: "", firmada: false });
    setAsistentesSeleccionados([]);
    setShowForm(false);
    setForm({ fecha: new Date().toISOString().split("T")[0], carpeta: "", asistentes: "", puntos: "", acuerdos: "", tareas_derivadas: "", firmada: false });
    cargar();
  };

  const toggleFirmada = async (acta) => {
    await api.entities.ActaReunion.update(acta.id, { firmada: !acta.firmada });
    cargar();
  };

  const eliminar = (id) => setConfirmEliminar(id);
  const confirmarEliminar = async () => {
    await api.entities.ActaReunion.delete(confirmEliminar);
    setConfirmEliminar(null);
    cargar();
  };

  if (loading) return (
    <div className="flex items-center justify-center py-12">
      <div className="spinner w-7 h-7" />
    </div>
  );

  // Carpetas únicas
  const carpetas = [...new Set(actas.map(a => a.carpeta).filter(Boolean))];
  const actasFiltradas = carpetaFiltro ? actas.filter(a => a.carpeta === carpetaFiltro) : actas;

  return (
    <div className="space-y-4">
      <ConfirmDialog open={!!confirmEliminar} mensaje="¿Eliminar esta acta?" textoConfirmar="Eliminar" onConfirm={confirmarEliminar} onCancel={() => setConfirmEliminar(null)} />
      {/* Botón nueva acta + filtro carpeta */}
      <div className="flex items-center gap-2">
        {carpetas.length > 0 && (
          <div className="flex items-center gap-1.5 flex-1 flex-wrap">
            <FolderOpen className="w-4 h-4 text-muted-foreground/80 flex-shrink-0" />
            <button onClick={() => setCarpetaFiltro("")} className={`text-xs px-2 py-1 rounded-lg font-semibold transition-colors ${!carpetaFiltro ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:bg-muted-foreground/20"} min-h-9`}>Todas</button>
            {carpetas.map(c => (
              <button key={c} onClick={() => setCarpetaFiltro(c)} className={`action text-xs px-2 py-1 font-semibold ${carpetaFiltro === c ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:bg-muted-foreground/20"} `}>{c}</button>
            ))}
          </div>
        )}
        {puedeEditar && (
          <Button onClick={() => setShowForm(v => !v)} className="ml-auto flex-shrink-0">
            <Plus className="w-4 h-4 mr-1" /> Nueva acta
          </Button>
        )}
      </div>

      {/* Formulario */}
      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
            className="card p-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label mb-1">Fecha de la reunión</label>
                <input type="date" value={form.fecha} onChange={e => setForm(f => ({ ...f, fecha: e.target.value }))}
                  className="control" />
              </div>
              <div>
                <label className="label mb-1">Carpeta</label>
                <input type="text" value={form.carpeta} onChange={e => setForm(f => ({ ...f, carpeta: e.target.value }))} placeholder="Ej: 2025, Junta directiva..."
                  className="control" list="carpetas-list" />
                <datalist id="carpetas-list">{carpetas.map(c => <option key={c} value={c} />)}</datalist>
              </div>
              <div className="col-span-2 relative">
                <label className="label mb-1">Asistentes</label>
                <button type="button" onClick={() => setDropdownOpen(v => !v)}
                  className="w-full rounded-xl border border-border px-3 py-2 text-sm text-left flex items-center justify-between bg-card">
                  <span className={asistentesSeleccionados.length ? "text-foreground" : "text-muted-foreground/80"}>
                    {asistentesSeleccionados.length ? `${asistentesSeleccionados.length} seleccionado${asistentesSeleccionados.length > 1 ? "s" : ""}` : "Seleccionar asistentes..."}
                  </span>
                  <ChevronDown className="w-4 h-4 text-muted-foreground/80" />
                </button>
                {asistentesSeleccionados.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {asistentesSeleccionados.map(n => (
                      <span key={n} className="badge bg-primary/10 text-brand flex gap-1">
                        {n} <button onClick={() => toggleAsistente(n)} className="action action-danger">×</button>
                      </span>
                    ))}
                  </div>
                )}
                <AnimatePresence>
                  {dropdownOpen && (
                    <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
                      className="absolute z-20 left-0 right-0 mt-1 bg-card rounded-xl border border-border shadow-lg max-h-48 overflow-y-auto">
                      {integrantes.map(int => (
                        <button key={int.id} type="button" onClick={() => toggleAsistente(int.nombre)}
                          className="w-full flex items-center gap-3 px-3 py-2 hover:bg-muted/50 text-sm text-left">
                          <div className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 ${asistentesSeleccionados.includes(int.nombre) ? "bg-primary border-primary" : "border-input"}`}>
                            {asistentesSeleccionados.includes(int.nombre) && <Check className="w-3 h-3 text-white" />}
                          </div>
                          <span className="text-foreground/80">{int.nombre}</span>
                          {int.cargo && <span className="hint ml-auto">{int.cargo}</span>}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <div className="col-span-2">
                <label className="label mb-1">Puntos tratados *</label>
                <textarea value={form.puntos} onChange={e => setForm(f => ({ ...f, puntos: e.target.value }))}
                  placeholder="Describe los puntos del orden del día..." rows={3}
                  className="control resize-none" />
              </div>
              <div className="col-span-2">
                <label className="label mb-1">Acuerdos adoptados</label>
                <textarea value={form.acuerdos} onChange={e => setForm(f => ({ ...f, acuerdos: e.target.value }))}
                  placeholder="Decisiones y acuerdos tomados..." rows={2}
                  className="control resize-none" />
              </div>
              <div className="col-span-2">
                <label className="label mb-1">Tareas derivadas</label>
                <textarea value={form.tareas_derivadas} onChange={e => setForm(f => ({ ...f, tareas_derivadas: e.target.value }))}
                  placeholder="Acciones a llevar a cabo tras la reunión..." rows={2}
                  className="control resize-none" />
              </div>
            </div>
            <div className="flex gap-2">
              <Button onClick={guardar}>Guardar acta</Button>
              <Button onClick={() => setShowForm(false)} variant="outline" className="rounded-xl">Cancelar</Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lista de actas */}
      {actas.length === 0 && !showForm && (
        <div className="muted-text text-center py-12">Sin actas registradas</div>
      )}
      <div className="space-y-3">
        {actasFiltradas.map(acta => (
          <div key={acta.id} className="card overflow-hidden">
            <div className="flex items-center gap-3 px-4 py-3 cursor-pointer"
              onClick={() => setExpandida(expandida === acta.id ? null : acta.id)}>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-foreground text-sm">📋 Reunión del {acta.fecha}</span>
                  {acta.firmada && <span className="badge bg-green-100 text-green-700">✓ Firmada</span>}
                </div>
                {acta.asistentes && <p className="hint mt-0.5 truncate">👥 {acta.asistentes}</p>}
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {puedeEditar && (
                  <>
                    <button onClick={(e) => { e.stopPropagation(); toggleFirmada(acta); }}
                      className="action text-muted-foreground/60 hover:text-green-500">
                      {acta.firmada ? <CheckSquare className="w-4 h-4 text-green-500" /> : <Square className="w-4 h-4" />}
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); iniciarEdicion(acta); }}
                      className="action text-muted-foreground/60 hover:text-brand">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); eliminar(acta.id); }}
                      className="action action-danger text-muted-foreground/60">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
                {expandida === acta.id ? <ChevronUp className="w-4 h-4 text-muted-foreground/80" /> : <ChevronDown className="w-4 h-4 text-muted-foreground/80" />}
              </div>
            </div>
            <AnimatePresence>
              {expandida === acta.id && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden border-t border-border/60">
                  {editandoId === acta.id ? (
                    <div className="px-4 py-3 space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="label mb-1">Fecha</label>
                          <input type="date" value={editForm.fecha} onChange={e => setEditForm(f => ({ ...f, fecha: e.target.value }))}
                            className="control" />
                        </div>
                        <div>
                          <label className="label mb-1">Carpeta</label>
                          <input type="text" value={editForm.carpeta} onChange={e => setEditForm(f => ({ ...f, carpeta: e.target.value }))} placeholder="Ej: 2025"
                            className="control" list="carpetas-list" />
                        </div>
                      </div>
                      {/* Asistentes multiselect */}
                      <div className="relative">
                        <label className="label mb-1">Asistentes</label>
                        <button type="button" onClick={() => setEditDropdownOpen(v => !v)}
                          className="w-full rounded-xl border border-border px-3 py-2 text-sm text-left flex items-center justify-between bg-card">
                          <span className={editAsistentes.length ? "text-foreground" : "text-muted-foreground/80"}>
                            {editAsistentes.length ? `${editAsistentes.length} seleccionado${editAsistentes.length > 1 ? "s" : ""}` : "Seleccionar asistentes..."}
                          </span>
                          <ChevronDown className="w-4 h-4 text-muted-foreground/80" />
                        </button>
                        {editAsistentes.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {editAsistentes.map(n => (
                              <span key={n} className="badge bg-primary/10 text-brand flex gap-1">
                                {n} <button onClick={() => toggleEditAsistente(n)} className="action action-danger">×</button>
                              </span>
                            ))}
                          </div>
                        )}
                        <AnimatePresence>
                          {editDropdownOpen && (
                            <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
                              className="absolute z-20 left-0 right-0 mt-1 bg-card rounded-xl border border-border shadow-lg max-h-40 overflow-y-auto">
                              {integrantes.map(int => (
                                <button key={int.id} type="button" onClick={() => toggleEditAsistente(int.nombre)}
                                  className="w-full flex items-center gap-3 px-3 py-2 hover:bg-muted/50 text-sm text-left">
                                  <div className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 ${editAsistentes.includes(int.nombre) ? "bg-primary border-primary" : "border-input"}`}>
                                    {editAsistentes.includes(int.nombre) && <Check className="w-3 h-3 text-white" />}
                                  </div>
                                  <span className="text-foreground/80">{int.nombre}</span>
                                </button>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                      <div>
                        <label className="label mb-1">Puntos tratados</label>
                        <textarea value={editForm.puntos} onChange={e => setEditForm(f => ({ ...f, puntos: e.target.value }))} rows={3}
                          className="control resize-none" />
                      </div>
                      <div>
                        <label className="label mb-1">Acuerdos adoptados</label>
                        <textarea value={editForm.acuerdos} onChange={e => setEditForm(f => ({ ...f, acuerdos: e.target.value }))} rows={2}
                          className="control resize-none" />
                      </div>
                      <div>
                        <label className="label mb-1">Tareas derivadas</label>
                        <textarea value={editForm.tareas_derivadas} onChange={e => setEditForm(f => ({ ...f, tareas_derivadas: e.target.value }))} rows={2}
                          className="control resize-none" />
                      </div>
                      <div className="flex gap-2">
                        <Button onClick={guardarEdicion}>Guardar cambios</Button>
                        <Button onClick={() => setEditandoId(null)} variant="outline" className="rounded-xl">Cancelar</Button>
                      </div>
                    </div>
                  ) : (
                    <div className="px-4 py-3 space-y-3">
                      {acta.puntos && (
                        <div>
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Puntos tratados</p>
                          <p className="text-sm text-foreground/80 whitespace-pre-wrap">{acta.puntos}</p>
                        </div>
                      )}
                      {acta.acuerdos && (
                        <div>
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Acuerdos</p>
                          <p className="text-sm text-foreground/80 whitespace-pre-wrap">{acta.acuerdos}</p>
                        </div>
                      )}
                      {acta.tareas_derivadas && (
                        <div>
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Tareas derivadas</p>
                          <p className="text-sm text-foreground/80 whitespace-pre-wrap">{acta.tareas_derivadas}</p>
                        </div>
                      )}
                      <MinutesTasksPanel actaId={acta.id} actaFecha={acta.fecha} />
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </div>
  );
}

export default withBackend(ActasReunionContent, ["ActaReunion"]);
