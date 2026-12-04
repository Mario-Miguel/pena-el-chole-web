import { useCallback, useState, type FormEvent } from "react";
import { Folder, Trash2, User } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Campo, DialogoAdaptable, DialogoConfirmar, FilaCampos } from "@/shared/ui";
import { Proveedores, Tickets } from "../api";
import { datosTicket, formularioDesde, TIPOS_TICKET } from "../logica";
import type { FormularioTicket, LineaEditable, Proveedor, TicketFactura } from "../tipos";
import { FotosEditor } from "./FotosEditor";
import { LineasTicket } from "./LineasTicket";
import { SelectNativo } from "./SelectNativo";
import { SelectorProveedor } from "./SelectorProveedor";
import type { Integrante } from "@/features/integrantes/tipos";
import { avisarFallo } from "@/shared/lib/avisos";

interface TicketFormularioProps {
  /** null = ticket nuevo. */
  ticket: TicketFactura | null;
  archivosIniciales?: File[];
  integrantes: readonly Integrante[];
  carpetas: readonly string[];
  proveedores: readonly Proveedor[];
  puedeGestionar: boolean;
  onCerrar: () => void;
}

/** Alta y edición de un ticket. Las fotos van arriba: es lo primero que se hace en el móvil. */
export function TicketFormulario({ ticket, archivosIniciales, integrantes, carpetas, proveedores, puedeGestionar, onCerrar }: TicketFormularioProps) {
  const [form, setForm] = useState<FormularioTicket>(() => formularioDesde(ticket));
  const [subiendo, setSubiendo] = useState(false);
  const [confirmarBorrado, setConfirmarBorrado] = useState(false);
  const crear = Tickets.useCrear();
  const actualizar = Tickets.useActualizar();
  const borrar = Tickets.useBorrar();
  const crearProveedor = Proveedores.useCrear();
  const guardando = crear.isPending || actualizar.isPending;

  const set = <K extends keyof FormularioTicket>(campo: K, valor: FormularioTicket[K]) =>
    setForm(f => ({ ...f, [campo]: valor }));
  const cambiarLineas = (fn: (l: LineaEditable[]) => LineaEditable[]) => setForm(f => ({ ...f, items: fn(f.items) }));
  const anadirFotos = useCallback((urls: string[]) => setForm(f => ({ ...f, fotos: [...f.fotos, ...urls] })), []);

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    if (subiendo) { toast.info("Espera a que terminen de subir las fotos"); return; }
    try {
      const datos = datosTicket(form);
      if (ticket) await actualizar.mutateAsync({ id: ticket.id, cambios: datos });
      else await crear.mutateAsync(datos);
      onCerrar();
    } catch (err) {
      avisarFallo(err, "No se pudo guardar el ticket");
    }
  };

  const confirmarBorrar = async () => {
    if (!ticket) return;
    try {
      await borrar.mutateAsync(ticket.id);
      setConfirmarBorrado(false);
      onCerrar();
    } catch (err) {
      avisarFallo(err, "No se pudo borrar el ticket");
    }
  };

  const altaProveedor = (nombre: string) =>
    crearProveedor.mutate({ nombre }, {
      onError: err => avisarFallo(err, "No se pudo crear el proveedor"),
    });

  const pie = (
    <div className="flex w-full gap-2">
      {ticket && (
        <Button type="button" variant="outline" size="icon" className="h-11 w-11 shrink-0 text-destructive"
          onClick={() => setConfirmarBorrado(true)} aria-label="Borrar ticket">
          <Trash2 />
        </Button>
      )}
      <Button type="submit" form="ticket-form" className="h-11 flex-1" disabled={guardando || subiendo}>
        {guardando && <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground" />}
        {subiendo ? "Subiendo fotos…" : ticket ? "Guardar cambios" : "Crear ticket"}
      </Button>
    </div>
  );

  return (
    <DialogoAdaptable abierto onCambiar={v => { if (!v) onCerrar(); }} titulo={ticket ? "Editar ticket" : "Nuevo ticket"} pie={pie}>
      <form id="ticket-form" onSubmit={guardar} className="space-y-4 pb-2">
        <Campo etiqueta="Fotos del ticket">
          <FotosEditor fotos={form.fotos} onAnadir={anadirFotos} archivosIniciales={archivosIniciales} onSubiendo={setSubiendo}
            onQuitar={i => setForm(f => ({ ...f, fotos: f.fotos.filter((_, j) => j !== i) }))} />
        </Campo>

        <Campo etiqueta="Nombre / descripción *" htmlFor="t-nombre">
          <Input id="t-nombre" className="h-10" required value={form.nombre} onChange={e => set("nombre", e.target.value)} />
        </Campo>

        <FilaCampos>
          <Campo etiqueta="Tipo" htmlFor="t-tipo">
            <SelectNativo id="t-tipo" value={form.tipo} onChange={e => set("tipo", e.target.value)}>
              {Object.entries(TIPOS_TICKET).map(([k, v]) => <option key={k} value={k}>{v.etiqueta}</option>)}
            </SelectNativo>
          </Campo>
          <Campo etiqueta="Fecha" htmlFor="t-fecha">
            <Input id="t-fecha" type="date" className="h-10" value={form.fecha} onChange={e => set("fecha", e.target.value)} />
          </Campo>
          <Campo etiqueta="Proveedor / tienda" htmlFor="t-proveedor">
            <SelectorProveedor id="t-proveedor" valor={form.proveedor} proveedores={proveedores}
              onCambiar={v => set("proveedor", v)} onCrear={altaProveedor} />
          </Campo>
          <Campo etiqueta={<span className="flex items-center gap-1"><User className="h-3 w-3" />Socio comprador</span>} htmlFor="t-socio">
            <SelectNativo id="t-socio" value={form.integrante_id} onChange={e => {
              const id = e.target.value;
              setForm(f => ({ ...f, integrante_id: id, integrante_nombre: integrantes.find(i => i.id === id)?.nombre ?? "" }));
            }}>
              <option value="">— Sin asignar —</option>
              {integrantes.map(i => <option key={i.id} value={i.id}>{i.nombre}</option>)}
            </SelectNativo>
          </Campo>
        </FilaCampos>

        <Campo etiqueta={<span className="flex items-center gap-1"><Folder className="h-3 w-3" />Carpeta / año</span>} htmlFor="t-carpeta">
          <SelectNativo id="t-carpeta" value={form.carpeta} onChange={e => set("carpeta", e.target.value)}>
            <option value="">— Sin carpeta —</option>
            {form.carpeta && !carpetas.includes(form.carpeta) && <option value={form.carpeta}>{form.carpeta}</option>}
            {carpetas.map(c => <option key={c} value={c}>{c}</option>)}
          </SelectNativo>
        </Campo>

        <LineasTicket lineas={form.items} onCambiar={cambiarLineas} />

        {form.items.length === 0 && (
          <Campo etiqueta="Importe total (€)" htmlFor="t-importe">
            <Input id="t-importe" type="number" inputMode="decimal" step="0.01" min="0" className="h-10"
              value={form.importe} onChange={e => set("importe", e.target.value)} />
          </Campo>
        )}

        {puedeGestionar && (
          <div className="flex min-h-12 flex-wrap items-center gap-2 rounded-xl bg-muted px-3 py-2">
            <Checkbox id="t-pagado" checked={form.pagado} onCheckedChange={v => set("pagado", v === true)} />
            <label htmlFor="t-pagado" className="py-1 text-sm font-medium">Ticket pagado</label>
            {form.pagado && (
              <Input type="date" aria-label="Fecha de pago" className="ml-auto h-9 w-auto bg-background"
                value={form.fecha_pago} onChange={e => set("fecha_pago", e.target.value)} />
            )}
          </div>
        )}

        <Campo etiqueta="Notas" htmlFor="t-notas">
          <Textarea id="t-notas" rows={2} className="resize-none" value={form.notas} onChange={e => set("notas", e.target.value)} />
        </Campo>
      </form>

      <DialogoConfirmar abierto={confirmarBorrado} mensaje={`¿Borrar el ticket "${ticket?.nombre ?? ""}"?`}
        onConfirmar={confirmarBorrar} onCancelar={() => setConfirmarBorrado(false)} />
    </DialogoAdaptable>
  );
}
