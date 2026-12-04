import { Button } from "@/components/ui/button";
import { Campo } from "@/shared/ui";
import { FILTROS_INICIALES, TIPOS_TICKET } from "../logica";
import type { FiltroPago, FiltrosTickets } from "../tipos";
import { SelectNativo } from "./SelectNativo";
import type { Integrante } from "@/features/integrantes/tipos";

interface FiltrosPanelProps {
  filtros: FiltrosTickets;
  onCambiar: (cambios: Partial<FiltrosTickets>) => void;
  proveedores: readonly string[];
  integrantes: readonly Integrante[];
}

/** Filtros de tipo, pago, proveedor y socio. */
export function FiltrosPanel({ filtros, onCambiar, proveedores, integrantes }: FiltrosPanelProps) {
  const { tipo, pago, proveedor, socio } = FILTROS_INICIALES;
  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-3">
      <div className="grid grid-cols-2 gap-2">
        <Campo etiqueta="Tipo" htmlFor="f-tipo">
          <SelectNativo id="f-tipo" value={filtros.tipo} onChange={e => onCambiar({ tipo: e.target.value })}>
            <option value="todos">Todos</option>
            {Object.entries(TIPOS_TICKET).map(([k, v]) => <option key={k} value={k}>{v.etiqueta}</option>)}
          </SelectNativo>
        </Campo>
        <Campo etiqueta="Estado de pago" htmlFor="f-pago">
          <SelectNativo id="f-pago" value={filtros.pago} onChange={e => onCambiar({ pago: e.target.value as FiltroPago })}>
            <option value="todos">Todos</option>
            <option value="pagado">Pagados</option>
            <option value="pendiente">Pendientes</option>
          </SelectNativo>
        </Campo>
        <Campo etiqueta="Proveedor" htmlFor="f-proveedor">
          <SelectNativo id="f-proveedor" value={filtros.proveedor} onChange={e => onCambiar({ proveedor: e.target.value })}>
            <option value="todos">Todos</option>
            {proveedores.map(p => <option key={p} value={p}>{p}</option>)}
          </SelectNativo>
        </Campo>
        <Campo etiqueta="Socio comprador" htmlFor="f-socio">
          <SelectNativo id="f-socio" value={filtros.socio} onChange={e => onCambiar({ socio: e.target.value })}>
            <option value="todos">Todos</option>
            {integrantes.map(i => <option key={i.id} value={i.id}>{i.nombre}</option>)}
          </SelectNativo>
        </Campo>
      </div>
      <Button variant="ghost" size="sm" className="h-9 w-full" onClick={() => onCambiar({ tipo, pago, proveedor, socio })}>
        Quitar filtros
      </Button>
    </div>
  );
}
