import { withBackend } from "@/components/shared/UnderConstruction";
import React, { useState, useEffect, useCallback } from "react";
import { api } from "@/api/client";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import PlayYearCard from "../play/PlayYearCard";
import NewYearDialog from "../play/NewYearDialog";
import { useAuth } from "@/app/auth/AuthContext";

function ObraContent() {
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
    <div className="flex items-center justify-center py-16">
      <div className="spinner" />
    </div>
  );

  return (
    <div>
      {puedeEditar && (
        <div className="flex justify-end mb-4">
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="w-4 h-4 mr-2" /> Nuevo año
          </Button>
        </div>
      )}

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

export default withBackend(ObraContent, ["ObraAnio", "ObraDocumento"]);
