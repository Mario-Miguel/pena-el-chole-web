import React, { useState, useEffect, useCallback } from "react";
import { api } from "@/api/client";
import { Users, Bell, BarChart2, ShoppingCart, Beer, CheckSquare, RefreshCw, ChevronDown, ChevronUp } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

const SECCIONES = [
  { id: "resumen", label: "Resumen general", emoji: "📊" },
  { id: "integrantes", label: "Integrantes", emoji: "👥" },
  { id: "cuentas", label: "Cuentas y compras", emoji: "💳" },
  { id: "tareas", label: "Tareas pendientes", emoji: "✅" },
  { id: "votaciones", label: "Votaciones", emoji: "🗳️" },
];

export default function PresidentPanel() {
  const [datos, setDatos] = useState(null);
  const [loading, setLoading] = useState(true);
  const [seccionAbierta, setSeccionAbierta] = useState("resumen");

  const cargar = useCallback(async () => {
    const [integrantes, items, tareas, votaciones, notifs, cervezas] = await Promise.all([
      api.entities.Integrante.list(),
      api.entities.ItemCompra.list(),
      api.entities.Tarea.list(),
      api.entities.Votacion.list(),
      api.entities.Notificacion.list("-created_date", 5),
      api.entities.ConsumoCerveza.filter({ archivado: false }),
    ]);
    setDatos({ integrantes, items, tareas, votaciones, notifs, cervezas });
    setLoading(false);
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  if (loading) return <div className="flex justify-center py-10"><div className="spinner" /></div>;

  const { integrantes, items, tareas, votaciones, notifs, cervezas } = datos;
  const itemsPendientes = items.filter(i => !i.comprado);
  const itemsComprados = items.filter(i => i.comprado && !i.pagado);
  const tareasPendientes = tareas.filter(t => !t.completada);
  const votacionesActivas = votaciones.filter(v => !v.completada);
  const deudaTotal = itemsComprados.reduce((s, i) => s + (i.precio || 0) * (i.cantidad || 1), 0);

  const toggle = (id) => setSeccionAbierta(s => s === id ? null : id);

  return (
    <div className="space-y-3">
      {/* Tarjetas resumen */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        {[
          { label: "Integrantes", val: integrantes.length, emoji: "👥" },
          { label: "Por comprar", val: itemsPendientes.length, emoji: "🛒" },
          { label: "Deuda pendiente", val: `${deudaTotal.toFixed(2)}€`, emoji: "💰" },
          { label: "Tareas pendientes", val: tareasPendientes.length, emoji: "✅" },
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
          <button onClick={() => toggle(sec.id)} className="w-full flex items-center justify-between px-5 py-4 hover:bg-muted/50 transition-colors">
            <span className="font-bold text-foreground/80 flex items-center gap-2 text-sm">
              <span>{sec.emoji}</span> {sec.label}
            </span>
            {seccionAbierta === sec.id ? <ChevronUp className="w-4 h-4 text-muted-foreground/80" /> : <ChevronDown className="w-4 h-4 text-muted-foreground/80" />}
          </button>

          {seccionAbierta === sec.id && (
            <div className="px-5 pb-4 border-t border-border/40 pt-3">
              {sec.id === "resumen" && (
                <div className="space-y-2 text-sm text-foreground/70">
                  <p>• {votacionesActivas.length} votación(es) activa(s)</p>
                  <p>• {notifs.length} notificaciones recientes</p>
                  <p>• {cervezas.reduce((s, c) => s + (c.cantidad || 0), 0)} cervezas registradas en total</p>
                  <div className="pt-2 flex flex-wrap gap-2">
                    <Link to={createPageUrl("Admin")} className="text-xs bg-primary text-white px-3 py-1.5 rounded-xl hover:bg-primary/90 transition-colors inline-flex items-center min-h-9">Panel Admin</Link>
                    <Link to={createPageUrl("Notificaciones")} className="text-xs bg-muted text-foreground/80 px-3 py-1.5 rounded-xl hover:bg-muted-foreground/20 transition-colors inline-flex items-center min-h-9">Notificaciones</Link>
                  </div>
                </div>
              )}
              {sec.id === "integrantes" && (
                <div className="space-y-1.5">
                  {integrantes.map(i => (
                    <div key={i.id} className="flex items-center justify-between text-sm py-1.5 border-b border-border/40 last:border-0">
                      <span className="text-foreground/80 font-medium">{i.nombre}</span>
                      <span className="hint capitalize">{i.cargo || i.categoria}</span>
                    </div>
                  ))}
                  <Link to={createPageUrl("Integrantes")} className="link text-xs mt-2 flex">Gestionar integrantes →</Link>
                </div>
              )}
              {sec.id === "cuentas" && (
                <div className="space-y-2">
                  <p className="text-sm text-foreground/70">Pendientes de compra: <b>{itemsPendientes.length}</b></p>
                  <p className="text-sm text-foreground/70">Comprados sin pagar: <b>{itemsComprados.length}</b> ({deudaTotal.toFixed(2)}€)</p>
                  <Link to={createPageUrl("Cuentas")} className="link text-xs mt-1 flex">Ir a la lista de compra →</Link>
                </div>
              )}
              {sec.id === "tareas" && (
                <div className="space-y-1.5">
                  {tareasPendientes.slice(0, 8).map(t => (
                    <div key={t.id} className="text-sm text-foreground/70 py-1 border-b border-border/40 last:border-0">
                      <span className="font-medium">{t.nombre}</span>
                      {t.categoria && <span className="hint ml-2 capitalize">({t.categoria})</span>}
                    </div>
                  ))}
                  {tareasPendientes.length === 0 && <p className="text-muted-foreground/50 text-sm">No hay tareas pendientes 🎉</p>}
                  <Link to={createPageUrl("ToDo")} className="link text-xs mt-1 flex">Ver todas las tareas →</Link>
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
                  <Link to={createPageUrl("Votaciones")} className="link text-xs mt-1 flex">Gestionar votaciones →</Link>
                </div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}