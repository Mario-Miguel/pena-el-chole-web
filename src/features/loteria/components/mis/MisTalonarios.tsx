import { Ticket } from "lucide-react";
import { EstadoVacio, Seccion } from "@/shared/ui";
import type { Loteria, TalonarioLoteria } from "../../tipos";
import { MiTalonario } from "./MiTalonario";

interface MisTalonariosProps {
  talonarios: readonly TalonarioLoteria[];
  loterias: readonly Loteria[];
  integranteId: string | null;
}

/** Talonarios asignados al socio conectado. */
export function MisTalonarios({ talonarios, loterias, integranteId }: MisTalonariosProps) {
  const mios = integranteId ? talonarios.filter(t => t.integrante_id === integranteId) : [];
  if (mios.length === 0) {
    return <Seccion><EstadoVacio icono={Ticket} titulo="No tienes talonarios asignados" /></Seccion>;
  }
  return (
    <div className="space-y-4">
      {mios.map(t => <MiTalonario key={t.id} talonario={t} loteria={loterias.find(l => l.id === t.loteria_id)} />)}
    </div>
  );
}
