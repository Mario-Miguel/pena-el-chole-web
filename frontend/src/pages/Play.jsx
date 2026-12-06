import React, { useState, useEffect, useCallback } from "react";
import { api } from "@/api/client";
import { Plus, Theater } from "lucide-react";
import HelpIcon from "../components/layout/HelpIcon";
import { Button } from "@/components/ui/button";
import PlayYearCard from "../components/play/PlayYearCard";
import NewYearDialog from "../components/play/NewYearDialog";
import { useAuth } from "../components/auth/AuthContext";

export default function PlayPage() {
  const { sesion } = useAuth();
  const puedeEditar = sesion?.esAdmin || sesion?.cargo === "presidente" || sesion?.cargo === "vicepresidente";
  const [anios, setAnios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);

  const cargar = useCallback(async () => {
    const data = await api.entities.ObraAnio.list("-anio");
    setAnios(data);
    setLoading(false);
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const handleCreate = async (datos) => {
    await api.entities.ObraAnio.create(datos);
    cargar();
  };

  const handleDelete = async (id) => {
    await api.entities.ObraAnio.delete(id);
    cargar();
  };

  if (loading) return (
    <div className="screen-loader">
      <div className="spinner" />
    </div>
  );

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Theater className="w-6 h-6 text-brand" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="headline text-3xl">Obra</h1>
              <HelpIcon section="obra" />
            </div>
            <p className="muted-text">Archivos por temporada</p>
          </div>
        </div>
        {puedeEditar && (
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="w-4 h-4 mr-2" /> Nuevo año
          </Button>
        )}
      </div>

      {anios.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-5xl mb-3">🎭</p>
          <p className="text-muted-foreground/50 text-sm">Crea la primera carpeta de temporada</p>
        </div>
      ) : (
        <div className="space-y-4">
          {anios.map(a => (
            <PlayYearCard key={a.id} obraAnio={a} onDelete={handleDelete} />
          ))}
        </div>
      )}

      <NewYearDialog open={dialogOpen} onClose={() => setDialogOpen(false)} onCreate={handleCreate} />
    </div>
  );
}