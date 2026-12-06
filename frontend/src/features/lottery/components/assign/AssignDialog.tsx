import { useState } from "react";
import { BarChart2, Settings } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog, SegmentedControl } from "@/shared/ui";
import { cn } from "@/lib/utils";
import { externalNames, sum } from "../../logic";
import type { Lottery, TicketBook } from "../../types";
import { AutomaticForm, canSaveAutomatic } from "./AutomaticForm";
import { ManualForm, canSaveManual } from "./ManualForm";
import { lotteryEligible, useAutomaticAssignment } from "./useAutomaticAssignment";
import { useManualAssignment } from "./useManualAssignment";
import type { Member } from "@/features/members/types";
import { notifyError } from "@/shared/lib/toasts";

type Modo = "auto" | "manual";
const MODOS = [
  { value: "auto", label: <><Settings className="mr-1 inline h-3 w-3" />Automático</> },
  { value: "manual", label: "Manual" },
] as const;

interface AssignDialogProps {
  abierto: boolean;
  onCambiar: (abierto: boolean) => void;
  loteria: Lottery;
  /** Talonarios de esta lotería. */
  talonarios: readonly TicketBook[];
  integrantes: readonly Member[];
}

/**
 * Asignar talonarios a socios y externos. Automático: N talonarios de X
 * papeletas por persona, numerados de seguido. Manual: un rango a mano.
 * Avisa (y no deja guardar) si se supera el total de papeletas de la campaña.
 */
export function AssignDialog({ abierto, onCambiar, loteria, talonarios, integrantes }: AssignDialogProps) {
  const [modo, setModo] = useState<Modo>("auto");
  const auto = useAutomaticAssignment(loteria, talonarios, integrantes);
  const manual = useManualAssignment(loteria, integrantes);

  const yaAsignadas = sum(talonarios, "cantidad_asignada");
  const limite = loteria.total_papeletas || 0;
  const restan = Math.max(0, limite - yaAsignadas);
  const externos = externalNames(talonarios);
  const puedeGuardar = modo === "auto" ? canSaveAutomatic(auto, yaAsignadas, limite) : canSaveManual(manual, yaAsignadas, limite);
  const guardando = modo === "auto" ? auto.guardando : manual.guardando;
  const personas = auto.seleccionados.length + auto.externosSeleccionados.length;

  const guardar = async () => {
    try {
      await (modo === "auto" ? auto.guardar() : manual.guardar());
      toast.success("Talonarios asignados");
      onCambiar(false);
    } catch (err) {
      notifyError(err, "No se pudieron asignar los talonarios");
    }
  };

  return (
    <ResponsiveDialog open={abierto} onOpenChange={onCambiar} width="lg"
      title="Asignar talonarios" description={loteria.nombre}
      footer={<>
        <Button variant="outline" onClick={() => onCambiar(false)}>Cancelar</Button>
        <Button onClick={guardar} disabled={!puedeGuardar}>
          {guardando ? "Guardando..." : modo === "auto" ? `Asignar (${personas} personas)` : "Asignar"}
        </Button>
      </>}>
      <div className="space-y-4 pb-2">
        <SegmentedControl options={MODOS} value={modo} onChange={setModo} fullWidth />
        {limite > 0 && (
          <div className={cn("flex items-center gap-2 rounded-lg px-3 py-2 text-xs",
            restan === 0 ? "bg-destructive/10 text-destructive" : "bg-info/10 text-info")}>
            <BarChart2 className="h-3.5 w-3.5 shrink-0" />
            <span><strong>{yaAsignadas}</strong> de <strong>{limite}</strong> papeletas asignadas · <strong>{restan}</strong> disponibles para repartir</span>
          </div>
        )}
        {modo === "auto"
          ? <AutomaticForm a={auto} loteriaId={loteria.id} nombresExternos={externos} yaAsignadas={yaAsignadas} limite={limite} />
          : <ManualForm m={manual} loteriaId={loteria.id} elegibles={lotteryEligible(integrantes)}
              nombresExternos={externos} yaAsignadas={yaAsignadas} limite={limite} />}
      </div>
    </ResponsiveDialog>
  );
}
