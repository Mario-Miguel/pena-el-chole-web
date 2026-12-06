import { withBackend } from "@/components/shared/UnderConstruction";
import React, { useState, useEffect, useCallback } from "react";
import { api } from "@/api/client";
import { Search, RefreshCw, Filter } from "lucide-react";
import { Selector } from "@/shared/ui";

const ENTIDADES = [
  "Todas", "ItemAlmacen", "MovimientoAlmacen", "Tarea", "VotoRespuesta",
  "ItemCompra", "PagoRegistrado", "Notificacion", "ChatMensaje", "Integrante",
  "Votacion", "DiaCalendario"
];

const ACCION_COLORS = {
  crear:    "bg-green-100 text-green-700",
  editar:   "bg-amber-100 text-amber-700",
  eliminar: "bg-red-100 text-red-700",
};

const ENTIDAD_EMOJIS = {
  ItemAlmacen: "📦", MovimientoAlmacen: "🔄", Tarea: "✅",
  VotoRespuesta: "🗳️", ItemCompra: "🛒", PagoRegistrado: "💰",
  Notificacion: "🔔", ChatMensaje: "💬", Integrante: "👤",
  Votacion: "📊", DiaCalendario: "📅",
};

function AuditoriaPanel() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtroUsuario, setFiltroUsuario] = useState("");
  const [filtroEntidad, setFiltroEntidad] = useState("Todas");

  const cargar = useCallback(async () => {
    setLoading(true);
    const data = await api.entities.AdminLog.list("-created_date", 200);
    setLogs(data);
    setLoading(false);
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const usuarios = [...new Set(logs.map(l => l.autor_nombre).filter(Boolean))].sort();

  const logsFiltrados = logs.filter(l => {
    const matchUser = !filtroUsuario || l.autor_nombre === filtroUsuario;
    const matchEnt = filtroEntidad === "Todas" || l.entidad === filtroEntidad;
    return matchUser && matchEnt;
  });

  return (
    <div className="space-y-4">
      {/* Filtros */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="flex items-center gap-2 bg-card border border-border rounded-xl px-3 py-2 flex-1 min-w-[160px]">
          <Search className="w-4 h-4 text-muted-foreground/50 flex-shrink-0" />
          <Selector
            value={filtroUsuario}
            onChange={e => setFiltroUsuario(e.target.value)}
            className="h-auto flex-1 border-0 bg-transparent p-0 shadow-none focus:ring-0 data-[state=open]:ring-0"
          >
            <option value="">Todos los usuarios</option>
            {usuarios.map(u => <option key={u} value={u}>{u}</option>)}
          </Selector>
        </div>
        <div className="flex items-center gap-2 bg-card border border-border rounded-xl px-3 py-2 flex-1 min-w-[160px]">
          <Filter className="w-4 h-4 text-muted-foreground/50 flex-shrink-0" />
          <Selector
            value={filtroEntidad}
            onChange={e => setFiltroEntidad(e.target.value)}
            className="h-auto flex-1 border-0 bg-transparent p-0 shadow-none focus:ring-0 data-[state=open]:ring-0"
          >
            {ENTIDADES.map(e => <option key={e} value={e}>{e}</option>)}
          </Selector>
        </div>
        <button onClick={cargar} className="p-2.5 rounded-xl border border-border bg-card hover:bg-muted/50 text-muted-foreground/80 transition-colors">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      <p className="hint">{logsFiltrados.length} evento(s) · últimas 200 acciones</p>

      {loading && (
        <div className="flex justify-center py-10">
          <div className="spinner w-7 h-7" />
        </div>
      )}

      {/* Timeline */}
      {!loading && (
        <div className="relative space-y-0">
          {logsFiltrados.length === 0 && (
            <p className="text-center text-muted-foreground/50 text-sm py-10">Sin resultados</p>
          )}
          {logsFiltrados.map((log, i) => (
            <div key={log.id} className="flex gap-3 group">
              {/* línea de tiempo */}
              <div className="flex flex-col items-center">
                <div className="w-8 h-8 rounded-full bg-card border-2 border-border/60 flex items-center justify-center text-sm flex-shrink-0 z-10">
                  {ENTIDAD_EMOJIS[log.entidad] || "🔹"}
                </div>
                {i < logsFiltrados.length - 1 && (
                  <div className="w-0.5 flex-1 bg-muted mt-1 mb-1 min-h-[12px]" />
                )}
              </div>
              {/* contenido */}
              <div className="flex-1 pb-3 pt-0.5">
                <div className="bg-card rounded-xl border border-border/60 shadow-sm px-4 py-3">
                  <div className="flex items-start justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`badge ${ACCION_COLORS[log.accion] || "bg-muted text-foreground/70"}`}>
                        {log.accion}
                      </span>
                      <span className="hint badge bg-muted/50 border border-border/60">
                        {log.entidad}
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground/50">
                      {new Date(log.created_date).toLocaleString("es-ES", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                  <p className="text-sm text-foreground/80 mt-1.5">{log.descripcion}</p>
                  <p className="hint mt-1">por <span className="font-medium text-muted-foreground">{log.autor_nombre || "Sistema"}</span></p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default withBackend(AuditoriaPanel, ["AdminLog"]);
