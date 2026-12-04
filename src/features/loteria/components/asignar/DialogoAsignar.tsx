import { useState } from "react";
import { BarChart2, Settings } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DialogoAdaptable, Segmentado } from "@/shared/ui";
import { cn } from "@/lib/utils";
import { nombresExternos, sumar } from "../../logica";
import type { Loteria, TalonarioLoteria } from "../../tipos";
import { FormAutomatico, puedeGuardarAutomatico } from "./FormAutomatico";
import { FormManual, puedeGuardarManual } from "./FormManual";
import { elegiblesLoteria, useAsignacionAutomatica } from "./useAsignacionAutomatica";
import { useAsignacionManual } from "./useAsignacionManual";
import type { Integrante } from "@/features/integrantes/tipos";
import { avisarError } from "@/shared/lib/avisos";

type Modo = "auto" | "manual";
const MODOS = [
  { valor: "auto", etiqueta: <><Settings className="mr-1 inline h-3 w-3" />Automático</> },
  { valor: "manual", etiqueta: "Manual" },
] as const;

interface DialogoAsignarProps {
  abierto: boolean;
  onCambiar: (abierto: boolean) => void;
  loteria: Loteria;
  /** Talonarios de esta lotería. */
  talonarios: readonly TalonarioLoteria[];
  integrantes: readonly Integrante[];
}

/**
 * Asignar talonarios a socios y externos. Automático: N talonarios de X
 * papeletas por persona, numerados de seguido. Manual: un rango a mano.
 * Avisa (y no deja guardar) si se supera el total de papeletas de la campaña.
 */
export function DialogoAsignar({ abierto, onCambiar, loteria, talonarios, integrantes }: DialogoAsignarProps) {
  const [modo, setModo] = useState<Modo>("auto");
  const auto = useAsignacionAutomatica(loteria, talonarios, integrantes);
  const manual = useAsignacionManual(loteria, integrantes);

  const yaAsignadas = sumar(talonarios, "cantidad_asignada");
  const limite = loteria.total_papeletas || 0;
  const restan = Math.max(0, limite - yaAsignadas);
  const externos = nombresExternos(talonarios);
  const puedeGuardar = modo === "auto" ? puedeGuardarAutomatico(auto, yaAsignadas, limite) : puedeGuardarManual(manual, yaAsignadas, limite);
  const guardando = modo === "auto" ? auto.guardando : manual.guardando;
  const personas = auto.seleccionados.length + auto.externosSeleccionados.length;

  const guardar = async () => {
    try {
      await (modo === "auto" ? auto.guardar() : manual.guardar());
      toast.success("Talonarios asignados");
      onCambiar(false);
    } catch (err) {
      avisarError(err, "No se pudieron asignar los talonarios");
    }
  };

  return (
    <DialogoAdaptable abierto={abierto} onCambiar={onCambiar} ancho="lg"
      titulo="Asignar talonarios" descripcion={loteria.nombre}
      pie={<>
        <Button variant="outline" onClick={() => onCambiar(false)}>Cancelar</Button>
        <Button onClick={guardar} disabled={!puedeGuardar}>
          {guardando ? "Guardando..." : modo === "auto" ? `Asignar (${personas} personas)` : "Asignar"}
        </Button>
      </>}>
      <div className="space-y-4 pb-2">
        <Segmentado opciones={MODOS} valor={modo} onCambiar={setModo} completo />
        {limite > 0 && (
          <div className={cn("flex items-center gap-2 rounded-lg px-3 py-2 text-xs",
            restan === 0 ? "bg-destructive/10 text-destructive" : "bg-info/10 text-info")}>
            <BarChart2 className="h-3.5 w-3.5 shrink-0" />
            <span><strong>{yaAsignadas}</strong> de <strong>{limite}</strong> papeletas asignadas · <strong>{restan}</strong> disponibles para repartir</span>
          </div>
        )}
        {modo === "auto"
          ? <FormAutomatico a={auto} loteriaId={loteria.id} nombresExternos={externos} yaAsignadas={yaAsignadas} limite={limite} />
          : <FormManual m={manual} loteriaId={loteria.id} elegibles={elegiblesLoteria(integrantes)}
              nombresExternos={externos} yaAsignadas={yaAsignadas} limite={limite} />}
      </div>
    </DialogoAdaptable>
  );
}
