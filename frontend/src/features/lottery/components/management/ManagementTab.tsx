import { useMemo, useState } from "react";
import { Search, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState, Section } from "@/shared/ui";
import { filterManagement, ticketBooksOf, type StatusFilter } from "../../logic";
import type { Lottery, TicketBook } from "../../types";
import { LotteryPanel } from "../panel/LotteryPanel";
import { ProgressChart } from "./ProgressChart";
import { AvailabilitySummary } from "./AvailabilitySummary";
import { SummaryTable } from "./SummaryTable";
import type { Member } from "@/features/members/types";

interface ManagementTabProps {
  loterias: Lottery[];
  talonarios: TicketBook[];
  integrantes: readonly Member[];
  puedeEditar: boolean;
  onCrear: () => void;
  onEditar: (loteria: Lottery) => void;
  onEliminar: (loteria: Lottery) => void;
}

/** Resúmenes, gráficas y la lista de campañas con sus talonarios. */
export function ManagementTab({ loterias, talonarios, integrantes, puedeEditar, onCrear, onEditar, onEliminar }: ManagementTabProps) {
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState<StatusFilter>("todas");
  const filtradas = useMemo(() => filterManagement(loterias, talonarios, estado, busqueda), [loterias, talonarios, estado, busqueda]);
  const buscando = !!busqueda.trim();

  return (
    <div className="space-y-4">
      <AvailabilitySummary loterias={loterias} talonarios={talonarios} />
      <SummaryTable loterias={loterias} talonarios={talonarios} />
      <ProgressChart loterias={loterias} talonarios={talonarios} />

      {loterias.length > 0 && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Buscar socio..." className="pl-9" aria-label="Buscar socio o campaña" />
          </div>
          <Select value={estado} onValueChange={v => setEstado(v as StatusFilter)}>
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
        <Section>
          <EmptyState icon={Ticket} title="No hay campañas de lotería"
            action={puedeEditar && <Button onClick={onCrear}>Crear la primera campaña</Button>} />
        </Section>
      ) : (
        filtradas.map(({ loteria, talonarios: visibles }) => (
          <LotteryPanel key={loteria.id} loteria={loteria}
            talonarios={ticketBooksOf(talonarios, loteria.id)} visibles={visibles}
            integrantes={integrantes} puedeEditar={puedeEditar} abiertoAlInicio={buscando}
            onEditar={onEditar} onEliminar={onEliminar} />
        ))
      )}
    </div>
  );
}
