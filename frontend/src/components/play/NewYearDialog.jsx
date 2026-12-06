import React, { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function NewYearDialog({ open, onClose, onCreate }) {
  const [anio, setAnio] = useState(new Date().getFullYear());
  const [titulo, setTitulo] = useState("");

  if (!open) return null;

  const handleCreate = () => {
    if (!anio) return;
    onCreate({ anio: Number(anio), titulo: titulo.trim() });
    setAnio(new Date().getFullYear());
    setTitulo("");
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-card rounded-2xl shadow-2xl w-full max-w-xs p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="headline text-lg">Nueva carpeta de año</h3>
          <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-muted"><X className="w-4 h-4 text-muted-foreground/80" /></button>
        </div>
        <div>
          <Label className="label-caps mb-1.5">Año *</Label>
          <Input type="number" value={anio} onChange={e => setAnio(e.target.value)} />
        </div>
        <div>
          <Label className="label-caps mb-1.5">Título de la obra</Label>
          <Input value={titulo} onChange={e => setTitulo(e.target.value)} placeholder="Ej: Don Juan Tenorio" />
        </div>
        <Button onClick={handleCreate} disabled={!anio} className="w-full">
          Crear carpeta
        </Button>
      </div>
    </div>
  );
}