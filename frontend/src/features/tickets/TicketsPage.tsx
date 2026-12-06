import { useMemo, useRef, useState, type ChangeEvent } from "react";
import { Camera, Plus, Receipt, Search, ShoppingCart, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loading, LoadError, Stat, EmptyState, Page, StatGrid, Section, CollapsibleSection } from "@/shared/ui";
import { euros } from "@/shared/lib/format";
import { usePermissions } from "@/shared/lib/permissions";
import { withBackend } from "@/components/shared/UnderConstruction";
import { Members } from "@/features/members/api";
import { PurchaseItems, Suppliers, Tickets } from "./api";
import { useFolders } from "./folders";
import {
  countByFolder, filterPurchases, filterTickets, INITIAL_FILTERS, hasExtraFilters,
  todayISO, supplierList, ticketsSummary,
} from "./logic";
import type { TicketFilters, PurchaseItemWithTicket, Ticket } from "./types";
import { FoldersBar } from "./components/FoldersBar";
import { PurchasePhotosDialog } from "./components/PurchasePhotosDialog";
import { PurchaseTicketCard } from "./components/PurchaseTicketCard";
import DebtsSection from "./components/DebtsSection";
import { FiltersPanel } from "./components/FiltersPanel";
import { SuppliersSection } from "./components/SuppliersSection";
import { TicketDetail } from "./components/TicketDetail";
import { TicketForm } from "./components/TicketForm";
import { TicketCard } from "./components/TicketCard";
import { notifyFailure } from "@/shared/lib/toasts";

interface FormularioAbierto { ticket: Ticket | null; archivos?: File[] }

function TicketsPage() {
  const { sesion, esAdmin } = usePermissions();
  const puedeEditar = !!sesion && !sesion.soloLectura;
  // Cualquier cargo (o admin) lleva los pagos, los proveedores y las deudas
  const puedeGestionar = puedeEditar && (esAdmin || !!sesion?.cargo);

  const tickets = Tickets.useList({ sort: "-created_date" });
  const { data: compras = [] } = PurchaseItems.useList({ sort: "-created_date" });
  const { data: integrantes = [] } = Members.useList({ sort: "nombre" });
  const { data: proveedores = [] } = Suppliers.useList({ sort: "nombre" });
  const actualizar = Tickets.useUpdate();
  const { carpetas, crear: crearCarpeta, borrar: borrarCarpeta } = useFolders();

  const [filtros, setFiltros] = useState<TicketFilters>(INITIAL_FILTERS);
  const [verFiltros, setVerFiltros] = useState(false);
  const [detalleId, setDetalleId] = useState<string | null>(null);
  const [formulario, setFormulario] = useState<FormularioAbierto | null>(null);
  const [compra, setCompra] = useState<PurchaseItemWithTicket | null>(null);
  const fotoRapida = useRef<HTMLInputElement>(null);

  const todos = tickets.data ?? [];
  const filtrados = useMemo(() => filterTickets(todos, filtros), [todos, filtros]);
  const resumen = useMemo(() => ticketsSummary(filtrados), [filtrados]);
  const comprasFiltradas = useMemo(() => filterPurchases(compras, filtros.busqueda), [compras, filtros.busqueda]);
  const nombresProveedor = useMemo(() => supplierList(proveedores, todos), [proveedores, todos]);
  const porCarpeta = useMemo(() => countByFolder(todos), [todos]);
  const detalle = detalleId ? todos.find(t => t.id === detalleId) ?? null : null;

  const cambiar = (cambios: Partial<TicketFilters>) => setFiltros(f => ({ ...f, ...cambios }));

  const cambiarPago = (t: Ticket) => {
    const pagado = !t.pagado;
    actualizar.mutate({ id: t.id, changes: { pagado, fecha_pago: pagado ? todayISO() : "" } }, {
      onError: e => notifyFailure(e, "No se pudo cambiar el estado de pago"),
    });
  };

  const alHacerFoto = (e: ChangeEvent<HTMLInputElement>) => {
    const archivos = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (archivos.length) setFormulario({ ticket: null, archivos });
  };

  return (
    <Page title="Tickets y facturas" icon={Receipt}
      description={resumen.total > 0 ? <>Total{filtros.carpeta ? ` (${filtros.carpeta})` : ""}: <span className="font-semibold text-brand">{euros(resumen.total)}</span></> : undefined}
      actions={puedeEditar && <>
        <Button variant="outline" className="h-10" onClick={() => fotoRapida.current?.click()}><Camera />Foto de ticket</Button>
        <Button className="h-10" onClick={() => setFormulario({ ticket: null })}><Plus />Añadir</Button>
      </>}>
      <input ref={fotoRapida} type="file" accept="image/*" capture="environment" className="hidden" onChange={alHacerFoto} />

      <div className="space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="h-10 bg-card pl-9" placeholder="Buscar tickets..." aria-label="Buscar tickets"
              value={filtros.busqueda} onChange={e => cambiar({ busqueda: e.target.value })} />
          </div>
          <Button variant={verFiltros || hasExtraFilters(filtros) ? "default" : "outline"} className="h-10"
            onClick={() => setVerFiltros(v => !v)} aria-expanded={verFiltros}>
            <SlidersHorizontal />Filtros
          </Button>
        </div>
        {verFiltros && <FiltersPanel filtros={filtros} onCambiar={cambiar} proveedores={nombresProveedor} integrantes={integrantes} />}
        {puedeGestionar && filtrados.length > 0 && (
          <StatGrid className="lg:grid-cols-2">
            <Stat label="Pendiente de pago" value={euros(resumen.pendiente)} tone="danger" />
            <Stat label="Pagado" value={euros(resumen.pagado)} tone="success" />
          </StatGrid>
        )}
      </div>

      <FoldersBar carpetas={carpetas} activa={filtros.carpeta} cuenta={porCarpeta}
        onElegir={carpeta => cambiar({ carpeta })} onCrear={crearCarpeta}
        onBorrar={c => { borrarCarpeta(c); if (filtros.carpeta === c) cambiar({ carpeta: null }); }} />

      {puedeGestionar && <SuppliersSection proveedores={proveedores} puedeBorrar={esAdmin} />}
      {puedeGestionar && <DebtsSection proveedores={proveedores} />}

      {!filtros.carpeta && comprasFiltradas.length > 0 && (
        <CollapsibleSection defaultOpen title={`De compras con foto de ticket (${comprasFiltradas.length})`}
          icon={<ShoppingCart className="h-4 w-4 text-brand" />}>
          <div className="divide-y divide-border">
            {comprasFiltradas.map(c => <PurchaseTicketCard key={c.id} compra={c} onAbrir={() => setCompra(c)} />)}
          </div>
        </CollapsibleSection>
      )}

      <Section noPadding title={`${filtros.carpeta ?? "Tickets y facturas"} (${filtrados.length})`}>
        {tickets.isLoading ? <Loading />
          : tickets.isError ? <LoadError error={tickets.error} onRetry={() => void tickets.refetch()} />
          : filtrados.length === 0
            ? <EmptyState icon={Receipt} title={`Sin tickets${filtros.carpeta ? ` en "${filtros.carpeta}"` : ""}`} />
            : (
              <div className="divide-y divide-border">
                {filtrados.map(t => (
                  <TicketCard key={t.id} ticket={t} puedeGestionar={puedeGestionar} puedeEditar={puedeEditar}
                    onVer={() => setDetalleId(t.id)} onEditar={() => setFormulario({ ticket: t })} onCambiarPago={() => cambiarPago(t)} />
                ))}
              </div>
            )}
      </Section>

      {detalle && (
        <TicketDetail ticket={detalle} puedeGestionar={puedeGestionar} puedeEditar={puedeEditar}
          cambiandoPago={actualizar.isPending} onCerrar={() => setDetalleId(null)}
          onCambiarPago={cambiarPago}
          onEditar={() => { setFormulario({ ticket: detalle }); setDetalleId(null); }} />
      )}

      {formulario && (
        <TicketForm ticket={formulario.ticket} archivosIniciales={formulario.archivos}
          integrantes={integrantes} carpetas={carpetas} proveedores={proveedores} puedeGestionar={puedeGestionar}
          onCerrar={() => setFormulario(null)} />
      )}

      {compra && <PurchasePhotosDialog compra={compra} onCerrar={() => setCompra(null)} />}
    </Page>
  );
}

export default withBackend(TicketsPage, ["TicketFactura", "Proveedor"]);
