import { withBackend } from "@/components/shared/UnderConstruction";
import React, { useState, useEffect, useCallback } from "react";
import { api } from "@/api/client";
import { RefreshCw } from "lucide-react";

const ACCION_COLORS = {
  crear:    "bg-green-100 text-green-700",
  editar:   "bg-amber-100 text-amber-700",
  eliminar: "bg-red-100 text-red-700",
};

const ENTIDAD_EMOJIS = {
  Integrante: "👤", SesionUsuario: "🔑", ItemAlmacen: "📦",
  Tarea: "✅", ItemCompra: "🛒", Notificacion: "🔔",
  ChatGrupo: "💬", ChatMensaje: "✉️", Votacion: "🗳️",
  AppConfig: "⚙️", PagoRegistrado: "💰", DiaCalendario: "📅",
};

function HistorialAuditoria() {
  const [historial, setHistorial] = useState([]);
  const [loading, setLoading] = useState(true);

  const cargar = useCallback(async () => {
    setLoading(true);
    const data = await api.entities.AdminLog.list("-created_date", 100);
    setHistorial(data);
    setLoading(false);
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  if (loading) return (
    <div className="flex justify-center py-10">
      <div className="spinner w-7 h-7" />
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-2">
        <p className="text-sm font-bold text-foreground/70">Historial de cambios en la app</p>
        <button onClick={cargar} className="p-2 rounded-xl border border-border bg-card hover:bg-muted/50 text-muted-foreground/80">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>
      <p className="hint mb-3">Últimas 100 acciones registradas · más reciente primero</p>

      {historial.length === 0 && (
        <p className="text-center text-muted-foreground/50 text-sm py-10">No hay cambios registrados todavía.<br/>Las acciones aparecerán aquí automáticamente.</p>
      )}

      <div className="overflow-x-auto rounded-2xl border border-border/60 shadow-sm">
        {historial.length > 0 && (
          <table className="min-w-full bg-card text-sm">
            <thead>
              <tr className="border-b border-border/60 bg-muted/50">
                <th className="px-4 py-3 text-left text-xs font-bold text-muted-foreground uppercase tracking-wide">Fecha</th>
                <th className="px-4 py-3 text-left text-xs font-bold text-muted-foreground uppercase tracking-wide">Acción</th>
                <th className="px-4 py-3 text-left text-xs font-bold text-muted-foreground uppercase tracking-wide">Sección</th>
                <th className="px-4 py-3 text-left text-xs font-bold text-muted-foreground uppercase tracking-wide">Descripción</th>
                <th className="px-4 py-3 text-left text-xs font-bold text-muted-foreground uppercase tracking-wide">Usuario</th>
              </tr>
            </thead>
            <tbody>
              {historial.map((cambio, i) => (
                <tr key={cambio.id} className={`border-b border-border/40 ${i % 2 === 0 ? "bg-card" : "bg-gray-50/50"}`}>
                  <td className="hint px-4 py-3 whitespace-nowrap">
                    {new Date(cambio.created_date).toLocaleString("es-ES", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" })}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`badge ${ACCION_COLORS[cambio.accion] || "bg-muted text-foreground/70"}`}>
                      {cambio.accion}
                    </span>
                  </td>
                  <td className="hint px-4 py-3">
                    {ENTIDAD_EMOJIS[cambio.entidad] || "🔹"} {cambio.entidad}
                  </td>
                  <td className="px-4 py-3 text-sm text-foreground/80">{cambio.descripcion}</td>
                  <td className="hint px-4 py-3 font-medium">{cambio.autor_nombre || "Sistema"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default withBackend(HistorialAuditoria, ["AdminLog"]);
