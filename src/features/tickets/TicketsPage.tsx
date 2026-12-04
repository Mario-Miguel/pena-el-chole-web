import { useMemo, useRef, useState, type ChangeEvent } from "react";
import { Camera, Plus, Receipt, Search, ShoppingCart, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Cargando, ErrorCarga, Estadistica, EstadoVacio, Pagina, RejillaEstadisticas, Seccion, SeccionPlegable } from "@/shared/ui";
import { euros } from "@/shared/lib/formato";
import { usePermisos } from "@/shared/lib/permisos";
import { conBackend } from "@/components/shared/EnConstruccion";
import { Integrantes } from "@/features/integrantes/api";
import { ItemsCompra, Proveedores, Tickets } from "./api";
import { useCarpetas } from "./carpetas";
import {
  contarPorCarpeta, filtrarCompras, filtrarTickets, FILTROS_INICIALES, hayFiltrosExtra,
  hoyISO, listaProveedores, resumenTickets,
} from "./logica";
import type { FiltrosTickets, ItemCompraConTicket, TicketFactura } from "./tipos";
import { CarpetasBarra } from "./components/CarpetasBarra";
import { CompraFotosDialogo } from "./components/CompraFotosDialogo";
import { CompraTicketTarjeta } from "./components/CompraTicketTarjeta";
import DeudasSeccion from "./components/DeudasSeccion";
import { FiltrosPanel } from "./components/FiltrosPanel";
import { ProveedoresSeccion } from "./components/ProveedoresSeccion";
import { TicketDetalle } from "./components/TicketDetalle";
import { TicketFormulario } from "./components/TicketFormulario";
import { TicketTarjeta } from "./components/TicketTarjeta";
import { avisarFallo } from "@/shared/lib/avisos";

interface FormularioAbierto { ticket: TicketFactura | null; archivos?: File[] }

function TicketsPage() {
  const { sesion, esAdmin } = usePermisos();
  const puedeEditar = !!sesion && !sesion.soloLectura;
  // Cualquier cargo (o admin) lleva los pagos, los proveedores y las deudas
  const puedeGestionar = puedeEditar && (esAdmin || !!sesion?.cargo);

  const tickets = Tickets.useLista({ sort: "-created_date" });
  const { data: compras = [] } = ItemsCompra.useLista({ sort: "-created_date" });
  const { data: integrantes = [] } = Integrantes.useLista({ sort: "nombre" });
  const { data: proveedores = [] } = Proveedores.useLista({ sort: "nombre" });
  const actualizar = Tickets.useActualizar();
  const { carpetas, crear: crearCarpeta, borrar: borrarCarpeta } = useCarpetas();

  const [filtros, setFiltros] = useState<FiltrosTickets>(FILTROS_INICIALES);
  const [verFiltros, setVerFiltros] = useState(false);
  const [detalleId, setDetalleId] = useState<string | null>(null);
  const [formulario, setFormulario] = useState<FormularioAbierto | null>(null);
  const [compra, setCompra] = useState<ItemCompraConTicket | null>(null);
  const fotoRapida = useRef<HTMLInputElement>(null);

  const todos = tickets.data ?? [];
  const filtrados = useMemo(() => filtrarTickets(todos, filtros), [todos, filtros]);
  const resumen = useMemo(() => resumenTickets(filtrados), [filtrados]);
  const comprasFiltradas = useMemo(() => filtrarCompras(compras, filtros.busqueda), [compras, filtros.busqueda]);
  const nombresProveedor = useMemo(() => listaProveedores(proveedores, todos), [proveedores, todos]);
  const porCarpeta = useMemo(() => contarPorCarpeta(todos), [todos]);
  const detalle = detalleId ? todos.find(t => t.id === detalleId) ?? null : null;

  const cambiar = (cambios: Partial<FiltrosTickets>) => setFiltros(f => ({ ...f, ...cambios }));

  const cambiarPago = (t: TicketFactura) => {
    const pagado = !t.pagado;
    actualizar.mutate({ id: t.id, cambios: { pagado, fecha_pago: pagado ? hoyISO() : "" } }, {
      onError: e => avisarFallo(e, "No se pudo cambiar el estado de pago"),
    });
  };

  const alHacerFoto = (e: ChangeEvent<HTMLInputElement>) => {
    const archivos = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (archivos.length) setFormulario({ ticket: null, archivos });
  };

  return (
    <Pagina titulo="Tickets y facturas" icono={Receipt}
      descripcion={resumen.total > 0 ? <>Total{filtros.carpeta ? ` (${filtros.carpeta})` : ""}: <span className="font-semibold text-marca">{euros(resumen.total)}</span></> : undefined}
      acciones={puedeEditar && <>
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
          <Button variant={verFiltros || hayFiltrosExtra(filtros) ? "default" : "outline"} className="h-10"
            onClick={() => setVerFiltros(v => !v)} aria-expanded={verFiltros}>
            <SlidersHorizontal />Filtros
          </Button>
        </div>
        {verFiltros && <FiltrosPanel filtros={filtros} onCambiar={cambiar} proveedores={nombresProveedor} integrantes={integrantes} />}
        {puedeGestionar && filtrados.length > 0 && (
          <RejillaEstadisticas className="lg:grid-cols-2">
            <Estadistica etiqueta="Pendiente de pago" valor={euros(resumen.pendiente)} tono="peligro" />
            <Estadistica etiqueta="Pagado" valor={euros(resumen.pagado)} tono="exito" />
          </RejillaEstadisticas>
        )}
      </div>

      <CarpetasBarra carpetas={carpetas} activa={filtros.carpeta} cuenta={porCarpeta}
        onElegir={carpeta => cambiar({ carpeta })} onCrear={crearCarpeta}
        onBorrar={c => { borrarCarpeta(c); if (filtros.carpeta === c) cambiar({ carpeta: null }); }} />

      {puedeGestionar && <ProveedoresSeccion proveedores={proveedores} puedeBorrar={esAdmin} />}
      {puedeGestionar && <DeudasSeccion proveedores={proveedores} />}

      {!filtros.carpeta && comprasFiltradas.length > 0 && (
        <SeccionPlegable inicialAbierta titulo={`De compras con foto de ticket (${comprasFiltradas.length})`}
          icono={<ShoppingCart className="h-4 w-4 text-marca" />}>
          <div className="divide-y divide-border">
            {comprasFiltradas.map(c => <CompraTicketTarjeta key={c.id} compra={c} onAbrir={() => setCompra(c)} />)}
          </div>
        </SeccionPlegable>
      )}

      <Seccion sinRelleno titulo={`${filtros.carpeta ?? "Tickets y facturas"} (${filtrados.length})`}>
        {tickets.isLoading ? <Cargando />
          : tickets.isError ? <ErrorCarga error={tickets.error} onReintentar={() => void tickets.refetch()} />
          : filtrados.length === 0
            ? <EstadoVacio icono={Receipt} titulo={`Sin tickets${filtros.carpeta ? ` en "${filtros.carpeta}"` : ""}`} />
            : (
              <div className="divide-y divide-border">
                {filtrados.map(t => (
                  <TicketTarjeta key={t.id} ticket={t} puedeGestionar={puedeGestionar} puedeEditar={puedeEditar}
                    onVer={() => setDetalleId(t.id)} onEditar={() => setFormulario({ ticket: t })} onCambiarPago={() => cambiarPago(t)} />
                ))}
              </div>
            )}
      </Seccion>

      {detalle && (
        <TicketDetalle ticket={detalle} puedeGestionar={puedeGestionar} puedeEditar={puedeEditar}
          cambiandoPago={actualizar.isPending} onCerrar={() => setDetalleId(null)}
          onCambiarPago={cambiarPago}
          onEditar={() => { setFormulario({ ticket: detalle }); setDetalleId(null); }} />
      )}

      {formulario && (
        <TicketFormulario ticket={formulario.ticket} archivosIniciales={formulario.archivos}
          integrantes={integrantes} carpetas={carpetas} proveedores={proveedores} puedeGestionar={puedeGestionar}
          onCerrar={() => setFormulario(null)} />
      )}

      {compra && <CompraFotosDialogo compra={compra} onCerrar={() => setCompra(null)} />}
    </Pagina>
  );
}

export default conBackend(TicketsPage, ["TicketFactura", "Proveedor"]);
