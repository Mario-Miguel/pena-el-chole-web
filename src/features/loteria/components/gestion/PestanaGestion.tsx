import { useMemo, useState } from "react";
import { Search, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EstadoVacio, Seccion } from "@/shared/ui";
import { filtrarGestion, talonariosDe, type FiltroEstado } from "../../logica";
import type { Loteria, TalonarioLoteria } from "../../tipos";
import { PanelLoteria } from "../panel/PanelLoteria";
import { GraficoProgreso } from "./GraficoProgreso";
import { ResumenDisponibilidad } from "./ResumenDisponibilidad";
import { TablaResumen } from "./TablaResumen";
import type { Integrante } from "@/features/integrantes/tipos";

interface PestanaGestionProps {
  loterias: Loteria[];
  talonarios: TalonarioLoteria[];
  integrantes: readonly Integrante[];
  puedeEditar: boolean;
  onCrear: () => void;
  onEditar: (loteria: Loteria) => void;
  onEliminar: (loteria: Loteria) => void;
}

/** Resúmenes, gráficas y la lista de campañas con sus talonarios. */
export function PestanaGestion({ loterias, talonarios, integrantes, puedeEditar, onCrear, onEditar, onEliminar }: PestanaGestionProps) {
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState<FiltroEstado>("todas");
  const filtradas = useMemo(() => filtrarGestion(loterias, talonarios, estado, busqueda), [loterias, talonarios, estado, busqueda]);
  const buscando = !!busqueda.trim();

  return (
    <div className="space-y-4">
      <ResumenDisponibilidad loterias={loterias} talonarios={talonarios} />
      <TablaResumen loterias={loterias} talonarios={talonarios} />
      <GraficoProgreso loterias={loterias} talonarios={talonarios} />

      {loterias.length > 0 && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Buscar socio..." className="pl-9" aria-label="Buscar socio o campaña" />
          </div>
          <Select value={estado} onValueChange={v => setEstado(v as FiltroEstado)}>
            <SelectTrigger className="sm:w-52" aria-label="Filtrar por estado"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas las campañas</SelectItem>
              <SelectItem value="activa">Solo activas</SelectItem>
              <SelectItem value="cerrada">Solo cerradas</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      {loterias.length === 0 ? (
        <Seccion>
          <EstadoVacio icono={Ticket} titulo="No hay campañas de lotería"
            accion={puedeEditar && <Button onClick={onCrear}>Crear la primera campaña</Button>} />
        </Seccion>
      ) : (
        filtradas.map(({ loteria, talonarios: visibles }) => (
          <PanelLoteria key={loteria.id} loteria={loteria}
            talonarios={talonariosDe(talonarios, loteria.id)} visibles={visibles}
            integrantes={integrantes} puedeEditar={puedeEditar} abiertoAlInicio={buscando}
            onEditar={onEditar} onEliminar={onEliminar} />
        ))
      )}
    </div>
  );
}
