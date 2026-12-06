import React, { useState } from "react";
import { api } from "@/api/client";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CalendarDays, Settings, X } from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";

export default function CountdownSettings({ cuentaAtras, onGuardar, onEliminar }) {
  const [open, setOpen] = useState(false);
  const [nombreEvento, setNombreEvento] = useState(cuentaAtras?.nombre_evento || "");
  const [fecha, setFecha] = useState(cuentaAtras?.fecha_objetivo ? new Date(cuentaAtras.fecha_objetivo) : null);
  const [guardando, setGuardando] = useState(false);

  const handleOpen = () => {
    setNombreEvento(cuentaAtras?.nombre_evento || "");
    setFecha(cuentaAtras?.fecha_objetivo ? new Date(cuentaAtras.fecha_objetivo) : null);
    setOpen(true);
  };

  const handleGuardar = async () => {
    if (!fecha) return;
    setGuardando(true);
    const endOfDay = new Date(fecha);
    endOfDay.setHours(23, 59, 59, 999);
    await onGuardar({ nombre_evento: nombreEvento, fecha_objetivo: endOfDay.toISOString() });
    setGuardando(false);
    setOpen(false);
  };

  return (
    <>
      <Button
        onClick={handleOpen}
        variant="outline"
        className="border-primary/20 text-brand hover:bg-primary/5 rounded-xl px-4 h-9 text-sm"
      >
        <Settings className="w-4 h-4 mr-2" />
        Configurar
      </Button>

      {open && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-card rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="headline text-xl">Configurar cuenta atrás</h3>
              <button onClick={() => setOpen(false)} className="p-1.5 rounded-xl hover:bg-muted transition-colors">
                <X className="w-5 h-5 text-muted-foreground/80" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <Label className="label-caps mb-1.5">
                  Nombre del evento (opcional)
                </Label>
                <Input
                  value={nombreEvento}
                  onChange={e => setNombreEvento(e.target.value)}
                  placeholder="Ej: Feria de Sevilla 2025"
                 
                />
              </div>

              <div>
                <Label className="label-caps mb-1.5">
                  Fecha objetivo
                </Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start rounded-xl border-border font-normal">
                      <CalendarDays className="w-4 h-4 mr-2 text-brand/60" />
                      {fecha ? format(fecha, "d 'de' MMMM, yyyy", { locale: es }) : "Seleccionar fecha"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 rounded-2xl shadow-2xl border-0" align="center">
                    <Calendar
                      mode="single"
                      selected={fecha}
                      onSelect={setFecha}
                      weekStartsOn={1}
                      locale={es}
                      className="rounded-2xl"
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="flex gap-2 pt-1">
                <Button
                  onClick={handleGuardar}
                  disabled={!fecha || guardando}
                  className="flex-1"
                >
                  {guardando ? "Guardando..." : "Guardar"}
                </Button>
                {cuentaAtras && (
                  <Button
                    onClick={() => { onEliminar(); setOpen(false); }}
                    variant="outline"
                    className="border-red-200 text-red-400 hover:bg-red-50 rounded-xl"
                  >
                    Eliminar
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}