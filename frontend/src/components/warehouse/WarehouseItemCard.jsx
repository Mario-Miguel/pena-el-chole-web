import React, { useState } from "react";
import { api } from "@/api/client";
import { Plus, Minus, Trash2, Package, ShoppingCart, AlertTriangle, Wrench } from "lucide-react";
import { getEstadoMantenimiento } from "./MaintenancePanel";
import { useAuth } from "@/app/auth/AuthContext";

export default function WarehouseItemCard({ item, onUpdate, onDelete, onAbrirDetalle, onCrearCompra }) {
  const { sesion } = useAuth();
  const [cantidad, setCantidad] = useState(item.cantidad ?? 0);
  const [editando, setEditando] = useState(false);
  const [inputVal, setInputVal] = useState("");

  const imagenDisplay = item.miniatura_url || item.imagen_urls?.[0] || item.imagen_url || null;

  const save = async (newVal) => {
    const anterior = cantidad;
    const v = Math.max(0, newVal);
    setCantidad(v);
    await api.entities.ItemAlmacen.update(item.id, { cantidad: v });
    if (v !== anterior) {
      const diff = Math.abs(v - anterior);
      const tipo = v > anterior ? "entrada" : "salida";
      await api.entities.MovimientoAlmacen.create({
        item_id: item.id,
        item_nombre: item.nombre,
        tipo,
        cantidad: diff,
        cantidad_anterior: anterior,
        cantidad_nueva: v,
        integrante_nombre: sesion?.nombre || "",
      });
      // Notificar admins si movimiento grande (≥10) o si es un artículo nuevo con entrada
      if (diff >= 10) {
        await api.entities.Notificacion.create({
          titulo: `⚠️ Movimiento alto en almacén`,
          mensaje: `${sesion?.nombre || "Alguien"} ${tipo === "entrada" ? "añadió" : "retiró"} ${diff} unidades de "${item.nombre}". Stock: ${anterior} → ${v}.`,
          tipo: "otro",
          leida_por: [],
        });
      }
    }
    onUpdate?.();
  };

  const handleInputBlur = () => {
    const parsed = parseInt(inputVal, 10);
    save(isNaN(parsed) ? 0 : parsed);
    setEditando(false);
  };

  const bajoBajo = typeof item.stock_minimo === "number" && item.stock_minimo > 0 && cantidad <= item.stock_minimo;
  const estadoMant = getEstadoMantenimiento(item);

  return (
    <div className={`tarjetaoverflow-hidden flex flex-col ${bajoBajo ? "border-amber-300" : "border-border/60"}`}>
      {/* Imagen — click abre detalle */}
      <div
        className="h-28 bg-muted/50 flex items-center justify-center cursor-pointer relative overflow-hidden"
        onClick={() => onAbrirDetalle?.(item)}>

        {imagenDisplay ?
        <img src={imagenDisplay} alt={item.nombre} className="w-full h-full object-cover" /> :

        <Package className="w-10 h-10 text-muted-foreground/40" />
        }
        {item.imagen_urls?.length > 1 &&
        <div className="absolute bottom-1 right-1 bg-black/50 text-white text-xs px-1.5 py-0.5 rounded-full">
            {item.imagen_urls.length}
          </div>
        }
      </div>

      {/* Info */}
      <div className="p-3 flex-1 flex flex-col gap-2">
        <p
          className="font-semibold text-foreground text-sm leading-tight cursor-pointer hover:text-brand transition-colors"
          onClick={() => onAbrirDetalle?.(item)}>

          {item.nombre}
        </p>
        {item.descripcion && <p className="hint line-clamp-2">{item.descripcion}</p>}
        {bajoBajo && (
          <div className="flex items-center gap-1 text-xs text-amber-600 bg-amber-50 rounded-lg px-2 py-1">
            <AlertTriangle className="w-3 h-3 flex-shrink-0" />
            <span>Mín. {item.stock_minimo}</span>
          </div>
        )}
        {estadoMant && (estadoMant.estado === "vencido" || estadoMant.estado === "proximo") && (
          <div className={`flex items-center gap-1 text-xs rounded-lg px-2 py-1 ${estadoMant.estado === "vencido" ? "text-red-600 bg-red-50" : "text-orange-500 bg-orange-50"}`}>
            <Wrench className="w-3 h-3 flex-shrink-0" />
            <span>{estadoMant.estado === "vencido" ? "Mant. vencido" : `Mant. en ${estadoMant.diasRestantes}d`}</span>
          </div>
        )}

        {/* Contador + acciones */}
        <div className="flex items-center gap-1 mt-auto">
          <button
            onClick={() => save(cantidad - 1)}
            className="relative before:absolute before:-inset-[6px] before:content-[''] w-7 h-7 rounded-lg bg-muted hover:bg-muted-foreground/20 flex items-center justify-center transition-colors flex-shrink-0">

            <Minus className="w-3.5 h-3.5 text-foreground/70" />
          </button>

          {editando ?
          <input
            autoFocus
            className="w-10 text-center font-bold text-foreground text-sm border border-primary/30 rounded-lg h-7 focus:outline-none"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value.replace(/\D/g, ""))}
            onBlur={handleInputBlur}
            onKeyDown={(e) => {if (e.key === "Enter") handleInputBlur();}} /> :


          <button
            className="relative before:absolute before:-inset-y-[6px] before:inset-x-0 before:content-[''] w-10 text-center font-bold text-foreground text-sm h-7 rounded-lg hover:bg-muted/50 transition-colors"
            onClick={() => {setInputVal(cantidad === 0 ? "" : String(cantidad));setEditando(true);}}>

              {cantidad}
            </button>
          }

          <button
            onClick={() => save(cantidad + 1)}
            className="relative before:absolute before:-inset-[6px] before:content-[''] w-7 h-7 rounded-lg bg-primary/10 hover:bg-primary/20 flex items-center justify-center transition-colors flex-shrink-0">

            <Plus className="w-3.5 h-3.5 text-brand" />
          </button>

          <div className="ml-auto flex items-center gap-1">
            <button
              onClick={() => onCrearCompra?.(item)}
              title="Añadir a Compras" className="action text-muted-foreground/60 mx-3 hover:text-brand">


              <ShoppingCart className="mx-1 lucide lucide-shopping-cart w-4 h-4" />
            </button>
            <button
              onClick={() => onDelete?.(item.id)}
              className="action action-danger text-muted-foreground/60">

              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>);

}