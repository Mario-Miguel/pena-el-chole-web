import { Button } from "@/components/ui/button";
import { Field, Selector } from "@/shared/ui";
import { INITIAL_FILTERS, TICKET_TYPES } from "../logic";
import type { PaymentFilter, TicketFilters } from "../types";
import type { Member } from "@/features/members/types";

interface FiltersPanelProps {
  filtros: TicketFilters;
  onCambiar: (cambios: Partial<TicketFilters>) => void;
  proveedores: readonly string[];
  integrantes: readonly Member[];
}

/** Filtros de tipo, pago, proveedor y socio. */
export function FiltersPanel({ filtros, onCambiar, proveedores, integrantes }: FiltersPanelProps) {
  const { tipo, pago, proveedor, socio } = INITIAL_FILTERS;
  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-3">
      <div className="grid grid-cols-2 gap-2">
        <Field label="Tipo" htmlFor="f-tipo">
          <Selector id="f-tipo" value={filtros.tipo} onChange={e => onCambiar({ tipo: e.target.value })}>
            <option value="todos">Todos</option>
            {Object.entries(TICKET_TYPES).map(([k, v]) => <option key={k} value={k}>{v.etiqueta}</option>)}
          </Selector>
        </Field>
        <Field label="Estado de pago" htmlFor="f-pago">
          <Selector id="f-pago" value={filtros.pago} onChange={e => onCambiar({ pago: e.target.value as PaymentFilter })}>
            <option value="todos">Todos</option>
            <option value="pagado">Pagados</option>
            <option value="pendiente">Pendientes</option>
          </Selector>
        </Field>
        <Field label="Proveedor" htmlFor="f-proveedor">
          <Selector id="f-proveedor" value={filtros.proveedor} onChange={e => onCambiar({ proveedor: e.target.value })}>
            <option value="todos">Todos</option>
            {proveedores.map(p => <option key={p} value={p}>{p}</option>)}
          </Selector>
        </Field>
        <Field label="Socio comprador" htmlFor="f-socio">
          <Selector id="f-socio" value={filtros.socio} onChange={e => onCambiar({ socio: e.target.value })}>
            <option value="todos">Todos</option>
            {integrantes.map(i => <option key={i.id} value={i.id}>{i.nombre}</option>)}
          </Selector>
        </Field>
      </div>
      <Button variant="ghost" size="sm" className="h-9 w-full" onClick={() => onCambiar({ tipo, pago, proveedor, socio })}>
        Quitar filtros
      </Button>
    </div>
  );
}
