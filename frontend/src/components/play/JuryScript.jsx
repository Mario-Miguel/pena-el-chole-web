import React, { useState, useEffect } from "react";
import { api } from "@/api/client";
import { Loader2, Save, Pencil, Gavel, ScrollText } from "lucide-react";
import { useAuth } from "@/app/auth/AuthContext";
import MediaGallery from "../shared/MediaGallery";

export default function JuryScript({ obraAnioId, obraAnio, titulo, descripcion, campoTexto, seccion, placeholder, icon: Icon }) {
  const { sesion } = useAuth();
  const puedeEditar = sesion?.esAdmin || sesion?.cargo === "presidente" || sesion?.cargo === "vicepresidente";
  const [texto, setTexto] = useState(obraAnio?.[campoTexto] || "");
  const [guardando, setGuardando] = useState(false);
  const [editando, setEditando] = useState(false);

  const DefaultIcon = Icon || Gavel;

  useEffect(() => {
    setTexto(obraAnio?.[campoTexto] || "");
    setEditando(false);
  }, [obraAnioId, obraAnio?.[campoTexto], campoTexto]);

  const handleSave = async () => {
    setGuardando(true);
    await api.entities.ObraAnio.update(obraAnioId, { [campoTexto]: texto });
    setGuardando(false);
    setEditando(false);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <DefaultIcon className="w-4 h-4 text-brand" />
          <div>
            <h4 className="font-bold text-foreground/80 text-sm">{titulo}</h4>
            <p className="hint">{descripcion}</p>
          </div>
        </div>
        {puedeEditar && !editando && (
          <button onClick={() => setEditando(true)} className="flex items-center gap-1 text-xs font-semibold text-brand bg-primary/5 hover:bg-primary/10 px-3 py-1.5 rounded-xl transition-colors min-h-9">
            <Pencil className="w-3 h-3" /> Editar
          </button>
        )}
      </div>

      {/* Text content */}
      {puedeEditar && editando ? (
        <div className="space-y-2 mb-3">
          <textarea
            className="control resize-none"
            rows={8}
            placeholder={placeholder}
            value={texto}
            onChange={e => setTexto(e.target.value)}
            autoFocus
          />
          <div className="flex gap-2">
            <button onClick={handleSave} disabled={guardando} className="btn btn-primary btn-sm flex gap-1.5 px-3 disabled:opacity-60 min-h-9">
              {guardando ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Guardar
            </button>
            <button onClick={() => { setEditando(false); setTexto(obraAnio?.[campoTexto] || ""); }} className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-border text-muted-foreground hover:bg-muted/50 min-h-9">
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        texto ? (
          <div className="panel px-3 py-2.5 mb-3 whitespace-pre-wrap text-sm text-foreground/80 leading-relaxed">{texto}</div>
        ) : (
          <p className="text-xs text-muted-foreground/50 italic mb-3">Sin guión definido{puedeEditar ? ". Pulsa Editar para añadirlo." : ""}</p>
        )
      )}

      {/* Media: fotos, vídeos, enlaces y YouTube */}
      <MediaGallery parentId={obraAnioId} seccion={seccion} />
    </div>
  );
}