import React, { useState, useEffect, useCallback } from "react";
import { api } from "@/api/client";
import { Plus, Medal } from "lucide-react";
import HelpIcon from "../components/layout/HelpIcon";
import { Button } from "@/components/ui/button";
import ResultYearCard from "../components/results/ResultYearCard";

export default function ResultsPage() {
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
    <div className="screen-loader">
      <div className="spinner" />
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
          <Medal className="w-6 h-6 text-brand" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="headline text-3xl">Resultados</h1>
            <HelpIcon section="resultados" />
          </div>
          <p className="muted-text">Clasificaciones por año</p>
        </div>
      </div>

      {/* Crear nuevo año */}
      <div className="flex gap-2 mb-8">
        <input
          type="number"
          value={nuevoAnio}
          onChange={e => setNuevoAnio(e.target.value)}
          placeholder={`Nuevo año (ej: ${new Date().getFullYear()})`}
          className="control flex-1"
          onKeyDown={e => e.key === "Enter" && handleCreate()}
        />
        <Button onClick={handleCreate} disabled={!nuevoAnio}>
          <Plus className="w-4 h-4 mr-1" /> Crear
        </Button>
      </div>

      {resultados.length === 0 ? (
        <div className="text-center py-20">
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