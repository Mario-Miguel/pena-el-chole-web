import React, { useState, useEffect, useCallback } from "react";
import { api } from "@/api/client";
import { useAuth } from "@/app/auth/AuthContext";
import {
  Plus, Trash2, RefreshCw, Eye, Users, MessageSquare, Bell,
  Shield, RotateCcw, ToggleLeft, ToggleRight, Database, Code,
  Settings, Activity, Wrench, ChevronDown, Trophy, Unlink
} from "lucide-react";
import { GoogleLinkRequestsPanel } from "@/features/auth/components/GoogleLinkRequestsPanel";
import { ALL_PAGES, UNDISABLEABLE, DISABLED_PAGES_CONFIG_KEY } from "../lib/menuConfig";
import HelpIcon from "../components/layout/HelpIcon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion, AnimatePresence } from "framer-motion";
import { createPageUrl } from "@/utils";
import { Link } from "react-router-dom";
import DataManager from "../components/admin/DataManager";
import AiCreator from "../components/admin/AiCreator";
import AuditPanel from "../components/admin/AuditPanel";
import PermissionsPanel from "../components/admin/PermissionsPanel";
import AppSettings from "../components/admin/AppSettings";
import GeneralSettings from "@/components/admin/GeneralSettings";
import NotificationSettings from "../components/admin/NotificationSettings";
import AuditHistory from "../components/admin/AuditHistory";
import { logAction } from "../lib/auditLog";
import PartnersManager from "../components/partners/PartnersManager";
import GamificationPanel from "../components/admin/GamificationPanel";
import Backup from "../components/admin/Backup";
import AppCode from "../components/admin/AppCode";

const TABS = [
  { id: "miembros",       label: "Miembros",       icon: Users },
  { id: "ajustes",        label: "Ajustes",        icon: Settings },
  { id: "comunicacion",   label: "Comunicación",   icon: MessageSquare },
  { id: "actividad",      label: "Actividad",      icon: Activity },
  { id: "logros",         label: "Logros",         icon: Trophy },
  { id: "datos",          label: "Datos",          icon: Database },
  { id: "codigo",         label: "Código",         icon: Code },
  { id: "herramientas",   label: "Herramientas",   icon: Wrench },
];

const SECCION_CONFIG = {
  ItemCompra:      { emoji: "🛒", label: "Compras",          color: "bg-green-50 border-green-200 text-green-700" },
  Notificacion:    { emoji: "🔔", label: "Notificaciones",   color: "bg-purple-50 border-purple-200 text-purple-700" },
  Votacion:        { emoji: "🗳️", label: "Votaciones",       color: "bg-amber-50 border-amber-200 text-amber-700" },
  Integrante:      { emoji: "👤", label: "Integrantes",      color: "bg-blue-50 border-blue-200 text-blue-700" },
  ChatGrupo:       { emoji: "💬", label: "Grupos de Chat",   color: "bg-sky-50 border-sky-200 text-sky-700" },
  ChatMensaje:     { emoji: "✉️", label: "Mensajes",         color: "bg-sky-50 border-sky-200 text-sky-700" },
  Tarea:           { emoji: "✅", label: "Tareas",           color: "bg-teal-50 border-teal-200 text-teal-700" },
  MediaItem:       { emoji: "🖼️", label: "Imágenes/Vídeos", color: "bg-pink-50 border-pink-200 text-pink-700" },
  Carpeta:         { emoji: "📁", label: "Carpetas",         color: "bg-yellow-50 border-yellow-200 text-yellow-700" },
  DeudaProveedor:  { emoji: "💸", label: "Deudas",           color: "bg-red-50 border-red-200 text-red-700" },
  PagoRegistrado:  { emoji: "💰", label: "Pagos",            color: "bg-emerald-50 border-emerald-200 text-emerald-700" },
  DiaCalendario:   { emoji: "📅", label: "Calendario",       color: "bg-indigo-50 border-indigo-200 text-indigo-700" },
  PlazoCalendario: { emoji: "📆", label: "Plazos",           color: "bg-indigo-50 border-indigo-200 text-indigo-700" },
  ItemAlmacen:     { emoji: "📦", label: "Almacén",          color: "bg-orange-50 border-orange-200 text-orange-700" },
  Sugerencia:      { emoji: "💡", label: "Sugerencias",      color: "bg-lime-50 border-lime-200 text-lime-700" },
  NotaPersonal:    { emoji: "📝", label: "Notas",            color: "bg-muted/50 border-border text-foreground/80" },
  ObraDocumento:   { emoji: "📐", label: "Documentos Obra",  color: "bg-muted/50 border-border text-foreground/80" },
};

function SectionHeader({ title, action }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">{title}</p>
      {action}
    </div>
  );
}

function Divider({ label }) {
  return (
    <div className="flex items-center gap-2 my-4">
      <div className="flex-1 h-px bg-muted" />
      <span className="text-xs text-muted-foreground/50 font-medium">{label}</span>
      <div className="flex-1 h-px bg-muted" />
    </div>
  );
}

export default function AdminPage() {
  const { sesion } = useAuth();
  const [tab, setTab] = useState("miembros");
  const [subTab, setSubTab] = useState({});
  const [integrantes, setIntegrantes] = useState([]);
  const [sesiones, setSesiones] = useState([]);
  const [grupos, setGrupos] = useState([]);
  const [notifs, setNotifs] = useState([]);
  const [logs, setLogs] = useState([]);
  const [papelera, setPapelera] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formUser, setFormUser] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [disabledPages, setDisabledPages] = useState([]);
  const [savingMenu, setSavingMenu] = useState(false);

  const cargar = useCallback(async () => {
    const [ints, sess, gs, notificaciones, logsData, papeleraData, fbData, appCfg] = await Promise.all([
      api.entities.Integrante.list(),
      api.entities.SesionUsuario.list(),
      api.entities.ChatGrupo.list(),
      api.entities.Notificacion.list("-created_date"),
      api.entities.AdminLog.list("-created_date", 100),
      api.entities.Papelera.list("-created_date"),
      api.entities.FeedbackApp.list("-created_date"),
      api.entities.AppConfig.filter({ clave: DISABLED_PAGES_CONFIG_KEY }),
    ]);
    setIntegrantes(ints.sort((a, b) => a.nombre.localeCompare(b.nombre)));
    setDisabledPages(appCfg[0]?.valor ? JSON.parse(appCfg[0].valor) : []);
    setSesiones(sess);
    setGrupos(gs);
    setNotifs(notificaciones);
    setLogs(logsData);
    setPapelera(papeleraData);
    setFeedbacks(fbData);
    setLoading(false);
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  if (!sesion?.esAdmin) {
    return (
      <div className="screen-loader flex-col gap-4">
        <Shield className="w-12 h-12 text-muted-foreground/40" />
        <p className="text-muted-foreground/80">Acceso restringido al administrador</p>
        <Link to={createPageUrl("Inicio")} className="link text-sm">Volver al inicio</Link>
      </div>
    );
  }

  const soloLectura = !!sesion?.soloLectura;

  const getSesion = (id) => sesiones.find(s => s.integrante_id === id);

  const togglePageDisabled = async (page) => {
    const newDisabled = disabledPages.includes(page)
      ? disabledPages.filter(p => p !== page)
      : [...disabledPages, page];
    setSavingMenu(true);
    const existing = await api.entities.AppConfig.filter({ clave: DISABLED_PAGES_CONFIG_KEY });
    if (existing.length > 0) {
      await api.entities.AppConfig.update(existing[0].id, { valor: JSON.stringify(newDisabled) });
    } else {
      await api.entities.AppConfig.create({ clave: DISABLED_PAGES_CONFIG_KEY, valor: JSON.stringify(newDisabled) });
    }
    setDisabledPages(newDisabled);
    setSavingMenu(false);
    const accion = newDisabled.includes(page) ? "eliminar" : "crear";
    await logAction({ accion, entidad: "AppConfig", descripcion: `Sección "${page}" ${newDisabled.includes(page) ? "desactivada" : "activada"} en el menú`, autorNombre: sesion?.nombre });
    window.dispatchEvent(new Event("menuConfigChanged"));
  };

  const handleCrearSesion = async () => {
    if (!formUser?.integranteId || !formUser?.contrasena) return;
    const usuario = (formUser.usuario || "").trim();
    if (!usuario) return;
    setGuardando(true);
    const existing = sesiones.find(s => s.integrante_id === formUser.integranteId);
    const intNombre = integrantes.find(i => i.id === formUser.integranteId)?.nombre || formUser.integranteId;
    // Validar que el usuario no esté repetido
    const duplicado = sesiones.find(s => s.usuario && s.usuario.toLowerCase() === usuario.toLowerCase() && s.integrante_id !== formUser.integranteId);
    if (duplicado) {
      alert("Ese nombre de usuario ya está en uso. Elige otro.");
      setGuardando(false);
      return;
    }
    if (existing) {
      await api.entities.SesionUsuario.update(existing.id, { contrasena: formUser.contrasena, usuario });
      await logAction({ accion: "editar", entidad: "SesionUsuario", descripcion: `Acceso actualizado para ${intNombre} (usuario: ${usuario})`, autorNombre: sesion?.nombre });
    } else {
      await api.entities.SesionUsuario.create({ integrante_id: formUser.integranteId, usuario, contrasena: formUser.contrasena });
      await logAction({ accion: "crear", entidad: "SesionUsuario", descripcion: `Acceso creado para ${intNombre} (usuario: ${usuario})`, autorNombre: sesion?.nombre });
    }
    setFormUser(null);
    setGuardando(false);
    cargar();
  };

  const handleResetPass = async (integranteId) => {
    const nueva = Math.random().toString(36).substring(2, 8).toUpperCase();
    const existing = sesiones.find(s => s.integrante_id === integranteId);
    const intNombre = integrantes.find(i => i.id === integranteId)?.nombre || integranteId;
    if (existing) {
      await api.entities.SesionUsuario.update(existing.id, { contrasena: nueva });
    } else {
      await api.entities.SesionUsuario.create({ integrante_id: integranteId, usuario: intNombre, contrasena: nueva });
    }
    await logAction({ accion: "editar", entidad: "SesionUsuario", descripcion: `Contraseña reseteada para ${intNombre}`, autorNombre: sesion?.nombre });
    alert(`Nueva contraseña: ${nueva}`);
    cargar();
  };

  const handleEliminarSesion = async (integranteId) => {
    const s = sesiones.find(s => s.integrante_id === integranteId);
    const intNombre = integrantes.find(i => i.id === integranteId)?.nombre || integranteId;
    if (s) {
      await api.entities.SesionUsuario.delete(s.id);
      await logAction({ accion: "eliminar", entidad: "SesionUsuario", descripcion: `Acceso revocado para ${intNombre}`, autorNombre: sesion?.nombre });
    }
    cargar();
  };

  const handleDesvincularGoogle = async (integranteId) => {
    const s = sesiones.find(s => s.integrante_id === integranteId);
    const intNombre = integrantes.find(i => i.id === integranteId)?.nombre || integranteId;
    if (!s?.google_email || !confirm(`¿Desvincular la cuenta de Google ${s.google_email} de ${intNombre}?`)) return;
    try {
      await api.auth.google.desvincularIntegrante(integranteId);
      await logAction({ accion: "editar", entidad: "SesionUsuario", descripcion: `Cuenta de Google desvinculada de ${intNombre} (${s.google_email})`, autorNombre: sesion?.nombre });
    } catch (e) {
      alert(e.message || "No se pudo desvincular la cuenta de Google");
    }
    cargar();
  };

  const handleToggleDisabled = async (integranteId) => {
    const s = sesiones.find(s => s.integrante_id === integranteId);
    if (!s) return;
    const intNombre = integrantes.find(i => i.id === integranteId)?.nombre || integranteId;
    const nuevoEstado = !s.disabled;
    await api.entities.SesionUsuario.update(s.id, { disabled: nuevoEstado });
    await logAction({ accion: "editar", entidad: "SesionUsuario", descripcion: `${intNombre} ${nuevoEstado ? "desactivado" : "activado"}`, autorNombre: sesion?.nombre });
    cargar();
  };

  const deleteMsgsSequentially = async (msgs) => {
    for (const m of msgs) await api.entities.ChatMensaje.delete(m.id);
  };

  const handleEliminarGrupo = async (grupoId) => {
    const grupo = grupos.find(g => g.id === grupoId);
    const msgs = await api.entities.ChatMensaje.filter({ grupo_id: grupoId });
    await deleteMsgsSequentially(msgs);
    await api.entities.ChatGrupo.delete(grupoId);
    await logAction({ accion: "eliminar", entidad: "ChatGrupo", descripcion: `Grupo eliminado: ${grupo?.nombre || grupoId}`, autorNombre: sesion?.nombre });
    cargar();
  };

  const handleEliminarMensajesGrupo = async (grupoId) => {
    const grupo = grupos.find(g => g.id === grupoId);
    const msgs = await api.entities.ChatMensaje.filter({ grupo_id: grupoId });
    await deleteMsgsSequentially(msgs);
    await logAction({ accion: "eliminar", entidad: "ChatMensaje", descripcion: `Mensajes borrados: ${grupo?.nombre || grupoId} (${msgs.length})`, autorNombre: sesion?.nombre });
    alert("Mensajes eliminados");
    cargar();
  };

  const handleEliminarNotif = async (id) => {
    const notif = notifs.find(n => n.id === id);
    await api.entities.Notificacion.delete(id);
    await logAction({ accion: "eliminar", entidad: "Notificacion", descripcion: `Notificación eliminada: "${notif?.titulo || id}"`, autorNombre: sesion?.nombre });
    cargar();
  };

  if (loading) return (
    <div className="screen-loader">
      <div className="spinner" />
    </div>
  );

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      {/* Header compacto */}
      <div className="flex items-center gap-3 mb-5">
        <div className="icon-box">
          <Shield className="w-5 h-5 text-brand" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h1 className="headline text-xl">Panel Admin</h1>
            <HelpIcon section="admin" />
          </div>
          <p className="hint">Gestión completa de la app</p>
        </div>
      </div>

      {soloLectura && (
        <div className="mb-4 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 flex items-center gap-2">
          <Eye className="w-4 h-4 text-amber-600 flex-shrink-0" />
          <p className="text-amber-700 text-xs font-semibold">Modo solo lectura — puedes ver todo el contenido pero no modificar nada</p>
        </div>
      )}

      {/* Navegación de tabs con iconos */}
      <div className="flex gap-1.5 mb-5 overflow-x-auto pb-1 scrollbar-hide">
        {TABS.map(t => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`acciongap-1.5 px-3 py-2 rounded-xl text-xs font-semibold ${
                active
                  ? "bg-primary text-white shadow-sm"
                  : "bg-card border border-border text-muted-foreground hover:border-primary/30 hover:text-brand"
              } `}
            >
              <Icon className="w-3.5 h-3.5 flex-shrink-0" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className={soloLectura ? "pointer-events-none select-none" : ""}
        >

          {/* ═══ MIEMBROS (Usuarios + Socios) ═══ */}
          {tab === "miembros" && (
            <div className="space-y-4">
              {/* Sub-tabs */}
              <div className="panel flex gap-1.5 p-1">
                {[{ id: "accesos", label: "Accesos" }, { id: "socios", label: "Socios y cuotas" }].map(st => (
                  <button
                    key={st.id}
                    onClick={() => setSubTab(p => ({ ...p, miembros: st.id }))}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      (subTab.miembros || "accesos") === st.id
                        ? "bg-card text-brand shadow-sm"
                        : "text-muted-foreground/80 hover:text-foreground/70"
                    } min-h-9`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              {(subTab.miembros || "accesos") === "accesos" && (
                <div className="space-y-2">
                  <GoogleLinkRequestsPanel className="mb-4" onResolved={cargar} />

                  <SectionHeader
                    title={`${integrantes.length} integrantes`}
                    action={
                      <Button onClick={() => setFormUser({ integranteId: "", usuario: "", contrasena: "" })} className="text-xs h-9 px-2.5">
                        <Plus className="w-3 h-3 mr-1" /> Asignar acceso
                      </Button>
                    }
                  />

                  <AnimatePresence>
                    {formUser && (
                      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                        className="card border-primary/20 p-4 space-y-3 mb-3">
                        <div>
                          <Label className="hint">Integrante</Label>
                          <Select value={formUser.integranteId} onValueChange={v => setFormUser(f => ({ ...f, integranteId: v, usuario: f.usuario || (integrantes.find(i => i.id === v)?.nombre || "") }))}>
                            <SelectTrigger className="mt-1 rounded-xl border-border text-sm h-9"><SelectValue placeholder="Seleccionar…" /></SelectTrigger>
                            <SelectContent>{integrantes.map(i => <SelectItem key={i.id} value={i.id}>{i.nombre}</SelectItem>)}</SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label className="hint">Usuario (para iniciar sesión)</Label>
                          <Input className="mt-1 text-sm h-9" placeholder="Ej: juanperez" value={formUser.usuario || ""} onChange={e => setFormUser(f => ({ ...f, usuario: e.target.value }))} />
                        </div>
                        <div>
                          <Label className="hint">Contraseña</Label>
                          <Input className="mt-1 text-sm h-9" placeholder="Mínimo 6 caracteres" value={formUser.contrasena} onChange={e => setFormUser(f => ({ ...f, contrasena: e.target.value }))} />
                        </div>
                        <div className="flex gap-2 justify-end">
                          <Button variant="outline" onClick={() => setFormUser(null)} className="rounded-xl text-xs h-9">Cancelar</Button>
                          <Button onClick={handleCrearSesion} disabled={!formUser.integranteId || !formUser.usuario || !formUser.contrasena || guardando} className="text-xs h-9">
                            {guardando ? "..." : "Guardar"}
                          </Button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {integrantes.map(int => {
                    const s = getSesion(int.id);
                    return (
                      <div key={int.id} className="bg-card rounded-xl border border-border/60 shadow-sm px-3 py-2.5 flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <span className="text-brand font-bold text-xs">{int.nombre[0]?.toUpperCase()}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-foreground text-sm leading-tight">{int.nombre}</p>
                          {s ? (
                            <div className="flex items-center gap-1 flex-wrap">
                              {s.disabled
                                ? <span className="text-xs text-red-500 font-semibold">Desactivado</span>
                                : <>
                                    <span className="text-xs text-muted-foreground font-semibold">@{s.usuario || int.nombre}</span>
                                    {s.google_email && <span className="text-xs text-muted-foreground truncate">· Google: {s.google_email}</span>}
                                  </>
                              }
                            </div>
                          ) : (
                            <p className="text-xs text-red-400">Sin acceso</p>
                          )}
                        </div>
                        <div className="flex gap-0.5">
                          {s && (
                            <button onClick={() => handleToggleDisabled(int.id)} title={s.disabled ? "Activar" : "Desactivar"} className={`p-1.5 rounded-lg transition-colors ${s.disabled ? "hover:bg-green-50 text-muted-foreground/50 hover:text-green-500" : "hover:bg-muted/50 text-green-500"}`}>
                              {s.disabled
                                ? <ToggleRight className="w-4 h-4" />
                                : <ToggleLeft className="w-4 h-4" />}
                            </button>
                          )}
                          <button onClick={() => handleResetPass(int.id)} title="Resetear" className="p-1.5 rounded-lg hover:bg-amber-50 text-amber-400 transition-colors">
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                          {s?.google_email && (
                            <button onClick={() => handleDesvincularGoogle(int.id)} title="Desvincular Google" className="action min-h-9 min-w-9">
                              <Unlink className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {s && (
                            <button onClick={() => handleEliminarSesion(int.id)} title="Revocar" className="p-1.5 rounded-lg hover:bg-red-50 text-red-300 hover:text-red-500 transition-colors">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {(subTab.miembros || "accesos") === "socios" && <PartnersManager />}
            </div>
          )}

          {/* ═══ AJUSTES (Apariencia + Menú + Privacidad) ═══ */}
          {tab === "ajustes" && (
            <AjustesConCategorias
              disabledPages={disabledPages}
              savingMenu={savingMenu}
              togglePageDisabled={togglePageDisabled}
            />
          )}

          {/* ═══ COMUNICACIÓN (Chat + Notificaciones) ═══ */}
          {tab === "comunicacion" && (
            <div className="space-y-4">
              <div className="panel flex gap-1.5 p-1">
                {[
                  { id: "grupos", label: "Grupos de chat" },
                  { id: "notifs", label: "Notificaciones" },
                  { id: "config_notif", label: "Config. canales" },
                ].map(st => (
                  <button
                    key={st.id}
                    onClick={() => setSubTab(p => ({ ...p, comunicacion: st.id }))}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      (subTab.comunicacion || "grupos") === st.id
                        ? "bg-card text-brand shadow-sm"
                        : "text-muted-foreground/80 hover:text-foreground/70"
                    } min-h-9`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              {(subTab.comunicacion || "grupos") === "grupos" && (
                <div className="space-y-2">
                  {grupos.filter(g => !g.es_bot && !g.es_privado).map(g => (
                    <div key={g.id} className="bg-card rounded-xl border border-border/60 shadow-sm px-3 py-2.5 flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${g.es_general ? "bg-primary" : "bg-muted"}`}>
                        <MessageSquare className={`w-4 h-4 ${g.es_general ? "text-white" : "text-muted-foreground/80"}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-foreground text-sm">{g.nombre}</p>
                        {g.descripcion && <p className="hint truncate">{g.descripcion}</p>}
                      </div>
                      <div className="flex gap-0.5">
                        <button onClick={() => handleEliminarMensajesGrupo(g.id)} title="Vaciar mensajes" className="p-1.5 rounded-lg hover:bg-amber-50 text-amber-400 transition-colors">
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                        {!g.es_general && (
                          <button onClick={async () => { if (!confirm(`¿Eliminar "${g.nombre}"?`)) return; await handleEliminarGrupo(g.id); }}
                            title="Eliminar grupo" className="p-1.5 rounded-lg hover:bg-red-50 text-red-300 hover:text-red-500 transition-colors">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {(subTab.comunicacion || "grupos") === "notifs" && (
                <div className="space-y-2">
                  {notifs.length === 0 && <p className="text-muted-foreground/50 text-sm text-center py-8">No hay notificaciones</p>}
                  {notifs.map(n => (
                    <div key={n.id} className="bg-card rounded-xl border border-border/60 shadow-sm px-3 py-2.5 flex items-center gap-3">
                      <Bell className="w-4 h-4 text-muted-foreground/50 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-foreground text-sm truncate">{n.titulo}</p>
                        <p className="hint">{n.tipo} · {(n.leida_por || []).length} leídas</p>
                      </div>
                      <button onClick={() => handleEliminarNotif(n.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-300 hover:text-red-500 transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {(subTab.comunicacion || "grupos") === "config_notif" && <NotificationSettings />}
            </div>
          )}

          {/* ═══ ACTIVIDAD (Log + Historial + Auditoría + Feedback) ═══ */}
          {tab === "actividad" && (
            <div className="space-y-4">
              <div className="panel flex gap-1.5 p-1 overflow-x-auto">
                {[
                  { id: "log", label: "Log" },
                  { id: "historial", label: "Historial" },
                  { id: "auditoria", label: "Auditoría" },
                  { id: "feedback", label: `Feedback${feedbacks.filter(f => !f.leido).length > 0 ? ` (${feedbacks.filter(f => !f.leido).length})` : ""}` },
                ].map(st => (
                  <button
                    key={st.id}
                    onClick={() => setSubTab(p => ({ ...p, actividad: st.id }))}
                    className={`flex-shrink-0 flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap px-2 ${
                      (subTab.actividad || "log") === st.id
                        ? "bg-card text-brand shadow-sm"
                        : "text-muted-foreground/80 hover:text-foreground/70"
                    } min-h-9`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              {(subTab.actividad || "log") === "log" && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="hint">Últimas 100 acciones</p>
                    {logs.length > 0 && (
                      <button onClick={async () => { if (!confirm("¿Vaciar el log?")) return; await Promise.all(logs.map(l => api.entities.AdminLog.delete(l.id))); cargar(); }}
                        className="text-xs text-red-400 hover:text-red-600 underline min-h-9">Vaciar</button>
                    )}
                  </div>
                  {logs.length === 0 && <p className="text-muted-foreground/50 text-sm text-center py-8">Sin actividad registrada</p>}
                  {logs.map(log => {
                    const c = log.accion === "crear" ? "bg-green-100 text-green-700" : log.accion === "eliminar" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700";
                    return (
                      <div key={log.id} className="bg-card rounded-xl border border-border/60 px-3 py-2.5 flex items-start gap-2">
                        <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full flex-shrink-0 mt-0.5 ${c}`}>{log.accion}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-foreground/80">{log.descripcion}</p>
                          <p className="hint">{log.autor_nombre} · {log.entidad} · {new Date(log.created_date).toLocaleString("es-ES")}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {(subTab.actividad || "log") === "historial" && <AuditHistory />}
              {(subTab.actividad || "log") === "auditoria" && <AuditPanel />}

              {(subTab.actividad || "log") === "feedback" && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="hint">{feedbacks.length} mensaje(s)</p>
                    {feedbacks.length > 0 && (
                      <button onClick={async () => { if (!confirm("¿Borrar todos?")) return; await Promise.all(feedbacks.map(f => api.entities.FeedbackApp.delete(f.id))); cargar(); }}
                        className="text-xs text-red-400 hover:text-red-600 underline min-h-9">Borrar todos</button>
                    )}
                  </div>
                  {feedbacks.length === 0 && <p className="text-muted-foreground/50 text-sm text-center py-8">No hay mensajes</p>}
                  {feedbacks.map(fb => {
                    const tipoColor = { error: "bg-red-100 text-red-700", sugerencia: "bg-blue-100 text-blue-700", mejora: "bg-amber-100 text-amber-700", otro: "bg-muted text-foreground/70" };
                    return (
                      <div key={fb.id} className={`bg-card rounded-xl border shadow-sm p-3 ${!fb.leido ? "border-primary/20" : "border-border/60 opacity-70"}`}>
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-1.5">
                            <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${tipoColor[fb.tipo] || tipoColor.otro}`}>{fb.tipo}</span>
                            <span className="hint">{fb.autor_nombre || "Anónimo"}</span>
                          </div>
                          <div className="flex gap-1">
                            {!fb.leido && (
                              <button onClick={() => api.entities.FeedbackApp.update(fb.id, { leido: true }).then(cargar)} className="action text-muted-foreground/60 text-xs hover:text-green-500" title="Marcar leído">✓</button>
                            )}
                            <button onClick={() => api.entities.FeedbackApp.delete(fb.id).then(cargar)} className="action action-danger text-red-400"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        </div>
                        <p className="text-sm text-foreground/80">{fb.mensaje}</p>
                        <p className="text-xs text-muted-foreground/50 mt-1">{new Date(fb.created_date).toLocaleString("es-ES")}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ═══ LOGROS (Gamificaciones) ═══ */}
          {tab === "logros" && <GamificationPanel sesion={sesion} />}

          {/* ═══ DATOS (Copia de seguridad) ═══ */}
          {tab === "datos" && <Backup sesion={sesion} />}

          {/* ═══ CÓDIGO (Visualizar y descargar) ═══ */}
          {tab === "codigo" && <AppCode />}

          {/* ═══ HERRAMIENTAS (Papelera + Gestor + IA) ═══ */}
          {tab === "herramientas" && (
            <div className="space-y-4">
              <Link to={createPageUrl("GuiaEstilo")} className="link text-sm">🎨 Guía de estilo de la app →</Link>
              <div className="panel flex gap-1.5 p-1">
                {[
                  { id: "papelera", label: `🗑️ Papelera${papelera.length > 0 ? ` (${papelera.length})` : ""}` },
                  { id: "gestor", label: "💾 Datos" },
                  { id: "ia", label: "✨ IA" },
                ].map(st => (
                  <button
                    key={st.id}
                    onClick={() => setSubTab(p => ({ ...p, herramientas: st.id }))}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      (subTab.herramientas || "papelera") === st.id
                        ? "bg-card text-brand shadow-sm"
                        : "text-muted-foreground/80 hover:text-foreground/70"
                    } min-h-9`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              {(subTab.herramientas || "papelera") === "papelera" && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="hint">{papelera.length} elemento(s) en la papelera</p>
                    {papelera.length > 0 && (
                      <button onClick={async () => { if (!confirm("¿Vaciar papelera?")) return; await Promise.all(papelera.map(p => api.entities.Papelera.delete(p.id))); cargar(); }}
                        className="text-xs text-red-400 hover:text-red-600 underline min-h-9">Vaciar</button>
                    )}
                  </div>
                  {papelera.length === 0 && <p className="text-muted-foreground/50 text-sm text-center py-8">La papelera está vacía</p>}
                  {(() => {
                    const secciones = {};
                    papelera.forEach(item => {
                      if (!secciones[item.entidad]) secciones[item.entidad] = [];
                      secciones[item.entidad].push(item);
                    });
                    return Object.entries(secciones).map(([entidad, items]) => {
                      const cfg = SECCION_CONFIG[entidad] || { emoji: "🗂️", label: entidad, color: "bg-muted/50 border-border text-foreground/70" };
                      return (
                        <div key={entidad}>
                          <div className={`flex items-center gap-2 px-2.5 py-1 rounded-lg border text-xs font-bold mb-1.5 mt-3 ${cfg.color}`}>
                            <span>{cfg.emoji}</span><span>{cfg.label}</span>
                            <span className="ml-auto opacity-60">{items.length}</span>
                          </div>
                          <div className="space-y-1.5">
                            {items.map(item => (
                              <div key={item.id} className="bg-card rounded-xl border border-border/60 px-3 py-2.5 flex items-center gap-3">
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-foreground/80 text-sm truncate">{item.descripcion}</p>
                                  <p className="hint">Por {item.eliminado_por} · {new Date(item.created_date).toLocaleDateString("es-ES")}</p>
                                </div>
                                <div className="flex gap-0.5 flex-shrink-0">
                                  <button onClick={async () => {
                                    try { const datos = JSON.parse(item.datos_json); const { id, created_date, updated_date, created_by, ...rest } = datos; await api.entities[item.entidad]?.create(rest); await api.entities.Papelera.delete(item.id); cargar(); }
                                    catch (e) { alert("No se pudo restaurar: " + e.message); }
                                  }} title="Restaurar" className="p-1.5 rounded-lg hover:bg-green-50 text-green-400 transition-colors">
                                    <RotateCcw className="w-3.5 h-3.5" />
                                  </button>
                                  <button onClick={async () => { if (!confirm("¿Eliminar definitivamente?")) return; await api.entities.Papelera.delete(item.id); cargar(); }}
                                    title="Eliminar" className="p-1.5 rounded-lg hover:bg-red-50 text-red-300 hover:text-red-500 transition-colors">
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              )}

              {(subTab.herramientas || "papelera") === "gestor" && <DataManager />}
              {(subTab.herramientas || "papelera") === "ia" && <AiCreator />}
            </div>
          )}

        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// ═══ AJUSTES CON CATEGORÍAS ═══
function AjustesConCategorias({ disabledPages, savingMenu, togglePageDisabled }) {
  const [abierto, setAbierto] = useState("general");

  const categorias = [
    { id: "general",    label: "General",    emoji: "⚙️" },
    { id: "apariencia", label: "Apariencia", emoji: "🎨" },
    { id: "menu",       label: "Menú",       emoji: "📋" },
    { id: "privacidad", label: "Privacidad", emoji: "🔒" },
  ];

  return (
    <div className="space-y-2">
      {categorias.map(cat => (
        <div key={cat.id} className="card overflow-hidden">
          <button
            onClick={() => setAbierto(a => a === cat.id ? null : cat.id)}
            className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-muted/50 transition-colors"
          >
            <span className="text-base">{cat.emoji}</span>
            <span className="flex-1 text-sm font-semibold text-foreground/80">{cat.label}</span>
            <ChevronDown className={`w-4 h-4 text-muted-foreground/80 transition-transform ${abierto === cat.id ? "rotate-180" : ""}`} />
          </button>

          {abierto === cat.id && (
            <div className="border-t border-border/40 px-4 pb-4 pt-3">
              {cat.id === "general" && <GeneralSettings />}
              {cat.id === "apariencia" && <AppSettings />}

              {cat.id === "menu" && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between mb-2">
                    <p className="hint">Activa o desactiva secciones para todos los usuarios.</p>
                    {savingMenu && <span className="hint animate-pulse">Guardando…</span>}
                  </div>
                  {ALL_PAGES.filter(p => !p.fixedFirst && !p.fixedLast).map(p => {
                    const isDisabled = disabledPages.includes(p.page);
                    const undisableable = UNDISABLEABLE.includes(p.page);
                    return (
                      <div key={p.page} className={`panel flex items-center gap-3 border px-3 py-2 ${isDisabled ? "border-border/60 opacity-50" : "border-border/60"}`}>
                        <span className="text-sm">{p.emoji}</span>
                        <span className="flex-1 text-sm text-foreground/80">{p.label}</span>
                        {undisableable ? (
                          <span className="text-xs text-muted-foreground/50 italic">fijo</span>
                        ) : (
                          <button onClick={() => togglePageDisabled(p.page)} disabled={savingMenu}
                            className={`action ${isDisabled ? "text-muted-foreground/50 hover:text-brand" : "text-brand hover:text-muted-foreground/80"} `}>
                            {isDisabled ? <ToggleLeft className="w-6 h-6" /> : <ToggleRight className="w-6 h-6" />}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {cat.id === "privacidad" && <AccesoPrivacidad />}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// Acceso: Permisos + Privacidad con sub-tabs
function AccesoPrivacidad() {
  const [subTab, setSubTab] = useState("permisos");
  return (
    <div className="space-y-3">
      <div className="panel flex gap-1.5 p-1">
        {[{ id: "permisos", label: "Permisos por rol" }, { id: "privacidad", label: "Privacidad" }].map(st => (
          <button key={st.id} onClick={() => setSubTab(st.id)}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              subTab === st.id ? "bg-card text-brand shadow-sm" : "text-muted-foreground/80 hover:text-foreground/70"
            } min-h-9`}>
            {st.label}
          </button>
        ))}
      </div>
      {subTab === "permisos" && <PermissionsPanel />}
      {subTab === "privacidad" && <PrivacidadInline />}
    </div>
  );
}

// Privacidad inline (antes era componente externo con mocks)
function PrivacidadInline() {
  const MODULOS = [
    { id: "Cuentas",   label: "Cuentas",   emoji: "💰" },
    { id: "Cerveza",   label: "La despensa de Simón",   emoji: "🍺" },
    { id: "Calendario",label: "Calendario",emoji: "📅" },
    { id: "Almacen",   label: "Almacén",   emoji: "📦" },
    { id: "Resultados",label: "Resultados",emoji: "🏆" },
  ];
  const [estados, setEstados] = useState({});
  const [guardado, setGuardado] = useState(false);
  const handleToggle = (id) => setEstados(e => ({ ...e, [id]: !e[id] }));
  const handleGuardar = () => { setGuardado(true); setTimeout(() => setGuardado(false), 2000); };

  return (
    <div className="space-y-2">
      <p className="hint mb-3">Activa o desactiva el acceso público a cada sección.</p>
      {MODULOS.map(m => (
        <div key={m.id} className="bg-card rounded-xl border border-border/60 px-3 py-2.5 flex items-center gap-3">
          <span className="text-base">{m.emoji}</span>
          <span className="flex-1 text-sm text-foreground/80">{m.label}</span>
          <div className="flex items-center gap-2">
            <span className={`text-xs ${estados[m.id] ? "text-muted-foreground/80" : "text-brand"}`}>{estados[m.id] ? "Privado" : "Público"}</span>
            <button onClick={() => handleToggle(m.id)} className={`before:absolute before:-inset-y-[10px] before:inset-x-0 before:content-[''] w-10 h-5 rounded-full transition-colors relative ${estados[m.id] ? "bg-muted-foreground/20" : "bg-primary"}`}>
              <span className={`absolute top-0.5 w-4 h-4 bg-card rounded-full shadow transition-all ${estados[m.id] ? "left-0.5" : "left-5.5"}`} />
            </button>
          </div>
        </div>
      ))}
      <button onClick={handleGuardar} className="btn btn-primary w-full mt-3">
        {guardado ? "✓ Guardado" : "Guardar cambios"}
      </button>
    </div>
  );
}