import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function NewFolderDialog({ open, onOpenChange, onCreate }) {
  const [nombre, setNombre] = useState("");
  const [anio, setAnio] = useState(new Date().getFullYear().toString());

  const handleCreate = () => {
    if (!nombre.trim()) return;
    onCreate({ nombre: nombre.trim(), anio: anio ? parseInt(anio) : null });
    setNombre("");
    setAnio(new Date().getFullYear().toString());
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-brand">Nueva carpeta</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 mt-2">
          <div>
            <Label className="text-sm font-medium text-foreground/80">Nombre</Label>
            <Input
              autoFocus
              className="mt-1 focus-visible:ring-primary/30"
              placeholder="Ej: Feria 2025"
              value={nombre}
              onChange={e => setNombre(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleCreate()}
            />
          </div>
          <div>
            <Label className="text-sm font-medium text-foreground/80">Año</Label>
            <Input
              type="number"
              className="mt-1 focus-visible:ring-primary/30"
              placeholder="2025"
              value={anio}
              onChange={e => setAnio(e.target.value)}
            />
          </div>
          <Button
            onClick={handleCreate}
            disabled={!nombre.trim()}
            className="w-full"
          >
            Crear carpeta
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}