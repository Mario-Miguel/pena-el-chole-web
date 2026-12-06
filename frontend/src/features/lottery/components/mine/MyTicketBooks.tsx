import { Ticket } from "lucide-react";
import { EmptyState, Section } from "@/shared/ui";
import type { Lottery, TicketBook } from "../../types";
import { MyTicketBook } from "./MyTicketBook";

interface MyTicketBooksProps {
  talonarios: readonly TicketBook[];
  loterias: readonly Lottery[];
  integranteId: string | null;
}

/** Talonarios asignados al socio conectado. */
export function MyTicketBooks({ talonarios, loterias, integranteId }: MyTicketBooksProps) {
  const mios = integranteId ? talonarios.filter(t => t.integrante_id === integranteId) : [];
  if (mios.length === 0) {
    return <Section><EmptyState icon={Ticket} title="No tienes talonarios asignados" /></Section>;
  }
  return (
    <div className="space-y-4">
      {mios.map(t => <MyTicketBook key={t.id} talonario={t} loteria={loterias.find(l => l.id === t.loteria_id)} />)}
    </div>
  );
}
