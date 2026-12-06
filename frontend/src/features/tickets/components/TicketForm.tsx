import { useCallback, useState, type FormEvent } from "react";
import { Folder, Trash2, User } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, ResponsiveDialog, ConfirmDialog, FieldRow, Selector } from "@/shared/ui";
import { Suppliers, Tickets } from "../api";
import { ticketData, formFrom, TICKET_TYPES } from "../logic";
import type { TicketFormData, EditableLine, Supplier, Ticket } from "../types";
import { PhotosEditor } from "./PhotosEditor";
import { TicketLines } from "./TicketLines";
import { SupplierPicker } from "./SupplierPicker";
import type { Member } from "@/features/members/types";
import { notifyFailure } from "@/shared/lib/toasts";

interface TicketFormProps {
  /** null = ticket nuevo. */
  ticket: Ticket | null;
  archivosIniciales?: File[];
  integrantes: readonly Member[];
  carpetas: readonly string[];
  proveedores: readonly Supplier[];
  puedeGestionar: boolean;
  onCerrar: () => void;
}

/** Alta y edición de un ticket. Las fotos van arriba: es lo primero que se hace en el móvil. */
export function TicketForm({ ticket, archivosIniciales, integrantes, carpetas, proveedores, puedeGestionar, onCerrar }: TicketFormProps) {
  const [form, setForm] = useState<TicketFormData>(() => formFrom(ticket));
  const [subiendo, setSubiendo] = useState(false);
  const [confirmarBorrado, setConfirmarBorrado] = useState(false);
  const crear = Tickets.useCreate();
  const actualizar = Tickets.useUpdate();
  const borrar = Tickets.useDelete();
  const crearProveedor = Suppliers.useCreate();
  const guardando = crear.isPending || actualizar.isPending;

  const set = <K extends keyof TicketFormData>(campo: K, valor: TicketFormData[K]) =>
    setForm(f => ({ ...f, [campo]: valor }));
  const cambiarLineas = (fn: (l: EditableLine[]) => EditableLine[]) => setForm(f => ({ ...f, items: fn(f.items) }));
  const anadirFotos = useCallback((urls: string[]) => setForm(f => ({ ...f, fotos: [...f.fotos, ...urls] })), []);

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    if (subiendo) { toast.info("Espera a que terminen de subir las fotos"); return; }
    try {
      const datos = ticketData(form);
      if (ticket) await actualizar.mutateAsync({ id: ticket.id, changes: datos });
      else await crear.mutateAsync(datos);
      onCerrar();
    } catch (err) {
      notifyFailure(err, "No se pudo guardar el ticket");
    }
  };

  const confirmarBorrar = async () => {
    if (!ticket) return;
    try {
      await borrar.mutateAsync(ticket.id);
      setConfirmarBorrado(false);
      onCerrar();
    } catch (err) {
      notifyFailure(err, "No se pudo borrar el ticket");
    }
  };

  const altaProveedor = (nombre: string) =>
    crearProveedor.mutate({ nombre }, {
      onError: err => notifyFailure(err, "No se pudo crear el proveedor"),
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
    <ResponsiveDialog open onOpenChange={v => { if (!v) onCerrar(); }} title={ticket ? "Editar ticket" : "Nuevo ticket"} footer={pie}>
      <form id="ticket-form" onSubmit={guardar} className="space-y-4 pb-2">
        <Field label="Fotos del ticket">
          <PhotosEditor fotos={form.fotos} onAnadir={anadirFotos} archivosIniciales={archivosIniciales} onSubiendo={setSubiendo}
            onQuitar={i => setForm(f => ({ ...f, fotos: f.fotos.filter((_, j) => j !== i) }))} />
        </Field>

        <Field label="Nombre / descripción *" htmlFor="t-nombre">
          <Input id="t-nombre" className="h-10" required value={form.nombre} onChange={e => set("nombre", e.target.value)} />
        </Field>

        <FieldRow>
          <Field label="Tipo" htmlFor="t-tipo">
            <Selector id="t-tipo" value={form.tipo} onChange={e => set("tipo", e.target.value)}>
              {Object.entries(TICKET_TYPES).map(([k, v]) => <option key={k} value={k}>{v.etiqueta}</option>)}
            </Selector>
          </Field>
          <Field label="Fecha" htmlFor="t-fecha">
            <Input id="t-fecha" type="date" className="h-10" value={form.fecha} onChange={e => set("fecha", e.target.value)} />
          </Field>
          <Field label="Proveedor / tienda" htmlFor="t-proveedor">
            <SupplierPicker id="t-proveedor" valor={form.proveedor} proveedores={proveedores}
              onCambiar={v => set("proveedor", v)} onCrear={altaProveedor} />
          </Field>
          <Field label={<span className="flex items-center gap-1"><User className="h-3 w-3" />Socio comprador</span>} htmlFor="t-socio">
            <Selector id="t-socio" value={form.integrante_id} onChange={e => {
              const id = e.target.value;
              setForm(f => ({ ...f, integrante_id: id, integrante_nombre: integrantes.find(i => i.id === id)?.nombre ?? "" }));
            }}>
              <option value="">— Sin asignar —</option>
              {integrantes.map(i => <option key={i.id} value={i.id}>{i.nombre}</option>)}
            </Selector>
          </Field>
        </FieldRow>

        <Field label={<span className="flex items-center gap-1"><Folder className="h-3 w-3" />Carpeta / año</span>} htmlFor="t-carpeta">
          <Selector id="t-carpeta" value={form.carpeta} onChange={e => set("carpeta", e.target.value)}>
            <option value="">— Sin carpeta —</option>
            {form.carpeta && !carpetas.includes(form.carpeta) && <option value={form.carpeta}>{form.carpeta}</option>}
            {carpetas.map(c => <option key={c} value={c}>{c}</option>)}
          </Selector>
        </Field>

        <TicketLines lineas={form.items} onCambiar={cambiarLineas} />

        {form.items.length === 0 && (
          <Field label="Importe total (€)" htmlFor="t-importe">
            <Input id="t-importe" type="number" inputMode="decimal" step="0.01" min="0" className="h-10"
              value={form.importe} onChange={e => set("importe", e.target.value)} />
          </Field>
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

        <Field label="Notas" htmlFor="t-notas">
          <Textarea id="t-notas" rows={2} className="resize-none" value={form.notas} onChange={e => set("notas", e.target.value)} />
        </Field>
      </form>

      <ConfirmDialog open={confirmarBorrado} message={`¿Borrar el ticket "${ticket?.nombre ?? ""}"?`}
        onConfirm={confirmarBorrar} onCancel={() => setConfirmarBorrado(false)} />
    </ResponsiveDialog>
  );
}
