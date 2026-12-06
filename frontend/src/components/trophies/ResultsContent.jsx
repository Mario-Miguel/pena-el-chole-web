import { withBackend } from "@/components/shared/UnderConstruction";
import React, { useState, useEffect, useCallback } from "react";
import { api } from "@/api/client";
import { Plus } from "lucide-react";
import ResultYearCard from "../results/ResultYearCard";

function ResultadosContent() {
  const [resultados, setResultados] = useState([]);
  const [loading, setLoading] = useState(true);
  const [nuevoAnio, setNuevoAnio] = useState("");

  const cargar = useCallback(async () => {
    const data = await api.entities.ResultadoAnio.list("-anio");
    setResultados(data);
    setLoading(false);
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const handleCreate = async () => {
    const anio = parseInt(nuevoAnio, 10);
    if (!anio) return;
    await api.entities.ResultadoAnio.create({ anio, filas: [] });
    setNuevoAnio("");
    cargar();
  };

  const handleDelete = async (id) => {
    await api.entities.ResultadoAnio.delete(id);
    cargar();
  };

  if (loading) return (
    <div className="flex items-center justify-center py-16">
      <div className="spinner" />
    </div>
  );

  return (
    <div>
      <div className="flex gap-2 mb-6">
        <input
          type="number"
          value={nuevoAnio}
          onChange={e => setNuevoAnio(e.target.value)}
          placeholder={`Nuevo año (ej: ${new Date().getFullYear()})`}
          className="control flex-1"
          onKeyDown={e => e.key === "Enter" && handleCreate()}
        />
        <button
          onClick={handleCreate}
          disabled={!nuevoAnio}
          className="btn btn-primary px-4 font-medium disabled:opacity-50 flex gap-1"
        >
          <Plus className="w-4 h-4" /> Crear
        </button>
      </div>

      {resultados.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-5xl mb-3">🏅</p>
          <p className="text-muted-foreground/50 text-sm">Crea el primer año de resultados</p>
        </div>
      ) : (
        <div className="space-y-4">
          {resultados.map(r => (
            <ResultYearCard key={r.id} resultado={r} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </div>
  );
}

export default withBackend(ResultadosContent, ["ResultadoAnio"]);
