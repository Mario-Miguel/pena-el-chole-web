import { useMemo, useState } from "react";
import { AlertCircle, Check, CheckCircle2, Euro, Plus, Trash2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DialogoConfirmar, Estadistica, Insignia, RejillaEstadisticas, Seccion } from "@/shared/ui";
import { euros, fecha, hoyISO } from "@/shared/lib/formato";
import { cn } from "@/lib/utils";
import { conBackend } from "@/components/shared/EnConstruccion";
import { DeudasProveedor } from "../api";
import { resumenDeudas } from "../logica";
import type { DeudaProveedor, Proveedor } from "../tipos";
import { DeudaFormulario } from "./DeudaFormulario";
import { avisarFallo } from "@/shared/lib/avisos";

interface DeudasSeccionProps {
  proveedores: readonly Proveedor[];
}

/** Deudas de la peña con proveedores del catálogo. */
function DeudasSeccion({ proveedores }: DeudasSeccionProps) {
  const { data: deudas = [] } = DeudasProveedor.useLista({ sort: "-created_date" });
  const actualizar = DeudasProveedor.useActualizar();
  const borrar = DeudasProveedor.useBorrar();
  const [creando, setCreando] = useState(false);
  const [aBorrar, setABorrar] = useState<DeudaProveedor | null>(null);
  const resumen = useMemo(() => resumenDeudas(deudas), [deudas]);
  const nombreProveedor = (id: string) => proveedores.find(p => p.id === id)?.nombre ?? "Proveedor eliminado";

  const cambiarPago = (d: DeudaProveedor) =>
    actualizar.mutate({ id: d.id, cambios: { pagado: !d.pagado, fecha_pago: d.pagado ? null : hoyISO() } }, {
      onError: e => avisarFallo(e, "No se pudo actualizar la deuda"),
    });

  const confirmarBorrado = () => {
    if (!aBorrar) return;
    borrar.mutate(aBorrar.id, { onError: e => avisarFallo(e, "No se pudo borrar la deuda") });
    setABorrar(null);
  };

  return (
    <Seccion titulo={<span className="flex items-center gap-1.5"><Euro className="h-4 w-4 text-marca" />Deudas con proveedores</span>}
      acciones={<Button size="sm" variant="outline" className="h-9" onClick={() => setCreando(true)}><Plus />Nueva deuda</Button>}>
      <div className="space-y-3">
        <RejillaEstadisticas className="lg:grid-cols-2">
          <Estadistica etiqueta="Pendiente" valor={euros(resumen.totalPendiente)} detalle={`${resumen.pendientes} deuda(s)`} tono="peligro" />
          <Estadistica etiqueta="Pagado" valor={euros(resumen.totalPagado)} detalle={`${resumen.pagadas} deuda(s)`} tono="exito" />
        </RejillaEstadisticas>

        {deudas.length === 0
          ? <p className="py-6 text-center text-sm text-muted-foreground">Sin deudas registradas</p>
          : (
            <ul className="space-y-2">
              {deudas.map(d => (
                <li key={d.id} className={cn("flex items-center gap-2 rounded-xl border px-3 py-2",
                  d.pagado ? "border-exito/20 bg-exito/5" : "border-destructive/20 bg-destructive/5")}>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">{nombreProveedor(d.proveedor_id)}</p>
                    {d.concepto && <p className="truncate text-xs text-muted-foreground">{d.concepto}</p>}
                    <div className="mt-0.5 flex flex-wrap items-center gap-2">
                      {d.fecha_vencimiento && <span className="text-[11px] text-muted-foreground">Vence: {fecha(d.fecha_vencimiento, "d MMM yy")}</span>}
                      {d.pagado
                        ? <Insignia tono="exito"><CheckCircle2 className="h-3 w-3" />Pagada{d.fecha_pago ? ` · ${fecha(d.fecha_pago, "d MMM yy")}` : ""}</Insignia>
                        : <Insignia tono="peligro"><AlertCircle className="h-3 w-3" />Pendiente</Insignia>}
                    </div>
                  </div>
                  <span className={cn("shrink-0 text-sm font-bold tabular-nums", d.pagado ? "text-exito" : "text-destructive")}>{euros(d.importe)}</span>
                  <div className="flex shrink-0 gap-1">
                    <Button variant="ghost" size="icon" onClick={() => cambiarPago(d)}
                      className={d.pagado ? "text-muted-foreground hover:text-aviso" : "text-muted-foreground hover:text-exito"}
                      aria-label={d.pagado ? "Marcar pendiente" : "Marcar pagada"} title={d.pagado ? "Marcar pendiente" : "Marcar pagada"}>
                      {d.pagado ? <Undo2 /> : <Check />}
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setABorrar(d)}
                      className="text-muted-foreground hover:text-destructive" aria-label="Borrar deuda">
                      <Trash2 />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
      </div>
      {creando && <DeudaFormulario proveedores={proveedores} onCerrar={() => setCreando(false)} />}
      <DialogoConfirmar abierto={!!aBorrar} mensaje={`¿Borrar la deuda con ${aBorrar ? nombreProveedor(aBorrar.proveedor_id) : ""}?`}
        onConfirmar={confirmarBorrado} onCancelar={() => setABorrar(null)} />
    </Seccion>
  );
}

export default conBackend(DeudasSeccion, ["DeudaProveedor", "Proveedor"], { compacto: true, titulo: "Deudas con proveedores" });
