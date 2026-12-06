import React from "react";
import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";

const CATEGORIA_LABELS = {
  estructural: "Estructural",
  soldadura: "Soldadura",
  pintura: "Pintura",
  decoracion: "Decoración",
  enramado: "Enramado",
  acabados: "Acabados",
  preparacion_materiales: "Prep. materiales",
  otros: "Otros",
};

const CATEGORIA_COLORS = {
  estructural: "bg-muted text-foreground/70",
  soldadura: "bg-orange-100 text-orange-700",
  pintura: "bg-blue-100 text-blue-700",
  decoracion: "bg-pink-100 text-pink-700",
  enramado: "bg-green-100 text-green-700",
  acabados: "bg-purple-100 text-purple-700",
  preparacion_materiales: "bg-yellow-100 text-yellow-700",
  otros: "bg-muted text-foreground/70",
};

export default function TaskItem({ tarea, onToggle, onClick }) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="bg-card rounded-xl border border-border/60 shadow-sm flex items-center gap-3 px-4 py-3 group cursor-pointer hover:border-primary/20 hover:shadow-md transition-all"
    >
      {/* Checkbox */}
      <button
        onClick={(e) => { e.stopPropagation(); onToggle(); }}
        className={`relative before:absolute before:-inset-[8px] before:content-[''] flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
          tarea.completada
            ? "bg-primary border-primary"
            : "border-input hover:border-primary/50"
        }`}
      >
        {tarea.completada && (
          <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        )}
      </button>

      {/* Content */}
      <div className="flex-1 min-w-0" onClick={onClick}>
        <p className={`font-semibold text-sm truncate ${tarea.completada ? "line-through text-muted-foreground/80" : "text-foreground"}`}>
          {tarea.nombre}
        </p>
        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
          {tarea.categoria && (
            <span className={`badge ${CATEGORIA_COLORS[tarea.categoria]}`}>
              {CATEGORIA_LABELS[tarea.categoria]}
            </span>
          )}
          {tarea.descripcion && (
            <span className="hint truncate max-w-[160px]">{tarea.descripcion}</span>
          )}
        </div>
      </div>

      <ChevronRight className="w-4 h-4 text-muted-foreground/50 group-hover:text-brand/40 flex-shrink-0 transition-colors" onClick={onClick} />
    </motion.div>
  );
}