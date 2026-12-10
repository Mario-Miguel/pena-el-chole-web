import React, { useState } from "react";
import { ChevronDown, ChevronUp, Trash2, Edit2, Check, X, ScrollText } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import PlaySection from "./PlaySection";
import JuryScript from "./JuryScript";
import { useAuth } from "@/app/auth/AuthContext";
import { api } from "@/api/client";
import { Input } from "@/components/ui/input";

export default function PlayYearCard({ obraAnio, onDelete }) {
  const { sesion } = useAuth();
  const puedeEditar = sesion?.esAdmin || sesion?.cargo === "presidente" || sesion?.cargo === "vicepresidente";
  const [abierto, setAbierto] = useState(false);
  const [editando, setEditando] = useState(false);
  const [titulo, setTitulo] = useState(obraAnio.titulo || "");

  const handleGuardar = async () => {
    await api.entities.ObraAnio.update(obraAnio.id, { titulo: titulo.trim() || `Obra ${obraAnio.anio}` });
    setEditando(false);
  };

  return (
    <div className="card overflow-hidden">
      <button
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-muted/50 transition-colors"
        onClick={() => setAbierto(o => !o)}
      >
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="icon-box">
            <span className="headline text-sm">{obraAnio.anio}</span>
          </div>
          <div className="text-left flex-1 min-w-0">
            {editando ? (
              <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                <Input 
                  value={titulo} 
                  onChange={e => setTitulo(e.target.value)} 
                  className="h-9 text-sm flex-1"
                  autoFocus
                  onKeyDown={e => { if (e.key === "Enter") handleGuardar(); if (e.key === "Escape") setEditando(false); }}
                />
                <button onClick={handleGuardar} className="p-1.5 rounded-xl bg-green-500 text-white hover:bg-green-600 transition-colors">
                  <Check className="w-4 h-4" />
                </button>
                <button onClick={() => { setEditando(false); setTitulo(obraAnio.titulo || ""); }} className="p-1.5 rounded-xl bg-muted-foreground/20 text-foreground/70 hover:bg-muted-foreground/30 transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <p className="font-bold text-foreground text-lg">{obraAnio.titulo || `Obra ${obraAnio.anio}`}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {puedeEditar && !editando && (
            <>
              <button
                onClick={e => { e.stopPropagation(); setEditando(true); }}
                className="p-1.5 rounded-xl text-muted-foreground/50 hover:text-brand hover:bg-primary/5 transition-colors"
              >
                <Edit2 className="w-4 h-4" />
              </button>
              <button
                onClick={e => { e.stopPropagation(); onDelete(obraAnio.id); }}
                className="p-1.5 rounded-xl text-muted-foreground/40 hover:text-red-400 hover:bg-red-50 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}
          {abierto ? <ChevronUp className="w-4 h-4 text-muted-foreground/80" /> : <ChevronDown className="w-4 h-4 text-muted-foreground/80" />}
        </div>
      </button>

      <AnimatePresence initial={false}>
        {abierto && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 pt-2 border-t border-border/40 space-y-5">
              <PlaySection obraAnioId={obraAnio.id} seccion="planos" />
              <div className="border-t border-border/60" />
              <PlaySection obraAnioId={obraAnio.id} seccion="memoria" />
              <div className="border-t border-border/60" />
              <PlaySection obraAnioId={obraAnio.id} seccion="maqueta" />
              <div className="border-t border-border/60" />
              <JuryScript obraAnioId={obraAnio.id} obraAnio={obraAnio}
                titulo="Guión del jurado de valoración artística"
                descripcion="Criterios y guion para la valoración"
                campoTexto="guion_jurado"
                seccion="guion_jurado"
                placeholder="Escribe aquí el guión del jurado de valoración artística: criterios de evaluación, puntuaciones, aspectos a valorar (originalidad, ejecución técnica, acabados, iluminación, movimiento...)"
              />
              <div className="border-t border-border/60" />
              <JuryScript obraAnioId={obraAnio.id} obraAnio={obraAnio}
                titulo="Guión jurado general pre-desfile"
                descripcion="Guion general del jurado antes del desfile"
                campoTexto="guion_jurado_general"
                seccion="guion_jurado_general"
                placeholder="Escribe aquí el guión del jurado general pre-desfile: aspectos generales, normativa, criterios comunes, calendario de valoración..."
                icon={ScrollText}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}