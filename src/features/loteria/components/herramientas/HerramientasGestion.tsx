import { useMemo, useState } from "react";
import { AlertTriangle, Bell, CheckCircle2, ClipboardList, Euro, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarraProgreso, DialogoConfirmar, Estadistica, EstadoVacio, Insignia, RejillaEstadisticas, SeccionPlegable } from "@/shared/ui";
import { euros } from "@/shared/lib/formato";
import { notificar, useEntregarTalonarios } from "../../api";
import {
  importeTitular, listosParaEntregar, pendientesTitular, porcentaje, recaudacionActivas, resumenTitulares,
} from "../../logica";
import type { Loteria, TalonarioLoteria } from "../../tipos";
import { TablaTitulares } from "./TablaTitulares";
import { avisarError } from "@/shared/lib/avisos";

interface HerramientasGestionProps {
  loterias: readonly Loteria[];
  talonarios: readonly TalonarioLoteria[];
}

type Confirmacion = "recordatorio" | "entregados" | null;

/**
 * Herramientas rápidas para la junta: quién tiene papeletas pendientes (y
 * recordárselo), quién debe entregar el dinero (y marcarlo) y una tabla de
 * estado por titular.
 */
export function HerramientasGestion({ loterias, talonarios }: HerramientasGestionProps) {
  const [filtro, setFiltro] = useState("todas");
  const [confirmar, setConfirmar] = useState<Confirmacion>(null);
  const entregarVarios = useEntregarTalonarios();

  const titulares = useMemo(() => {
    const ids = new Set((filtro === "todas" ? loterias : loterias.filter(l => l.id === filtro)).map(l => l.id));
    return resumenTitulares(talonarios.filter(t => ids.has(t.loteria_id)));
  }, [loterias, talonarios, filtro]);
  const conPendientes = titulares.filter(s => pendientesTitular(s) > 0);
  const listos = listosParaEntregar(titulares);
  const recaudacion = useMemo(() => recaudacionActivas(loterias, talonarios), [loterias, talonarios]);

  const marcarEntregados = async () => {
    try {
      await entregarVarios.mutateAsync({ talonarios: listos.flatMap(s => s.talonarios), loterias });
      setConfirmar(null);
    } catch (err) {
      avisarError(err);
    }
  };

  const enviarRecordatorios = () => {
    conPendientes.forEach(s => notificar(
      "🎫 Recuerda entregar el dinero de lotería",
      `Tienes ${pendientesTitular(s)} papeletas pendientes de vender o devolver. Por favor, gestiona tu talonario cuanto antes.`,
    ));
    setConfirmar(null);
    toast.success("Recordatorios enviados");
  };

  return (
    <div className="space-y-3">
      <RejillaEstadisticas>
        <Estadistica etiqueta="Sin vender todo" valor={conPendientes.length} icono={AlertTriangle} tono={conPendientes.length > 0 ? "aviso" : "exito"} />
        <Estadistica etiqueta="Listos p/ entregar" valor={listos.length} icono={CheckCircle2} tono="info" />
        <Estadistica etiqueta="Recaudado" valor={euros(recaudacion.real)} icono={Euro} tono="marca" detalle="Campañas activas" />
        <Estadistica etiqueta="Esperado" valor={euros(recaudacion.esperada)} icono={TrendingUp} tono="neutro" detalle="Campañas activas" />
      </RejillaEstadisticas>

      <Select value={filtro} onValueChange={setFiltro}>
        <SelectTrigger aria-label="Filtrar por campaña"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="todas">Todas las campañas</SelectItem>
          {loterias.map(l => <SelectItem key={l.id} value={l.id}>{l.nombre}</SelectItem>)}
        </SelectContent>
      </Select>

      <SeccionPlegable inicialAbierta icono={<AlertTriangle className="h-4 w-4 shrink-0 text-aviso" />}
        titulo={<>Socios con papeletas pendientes
          {conPendientes.length > 0 && <Insignia tono="aviso">{conPendientes.length}</Insignia>}</>}>
        {conPendientes.length === 0 ? (
          <EstadoVacio icono={CheckCircle2} titulo="¡Todos los socios han completado sus ventas!" className="py-6" />
        ) : (
          <>
            <div className="divide-y divide-border">
              {conPendientes.map(s => (
                <div key={s.clave} className="flex items-center justify-between gap-2 px-4 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">{s.nombre}</p>
                    <div className="mt-0.5 flex items-center gap-2">
                      <BarraProgreso pct={porcentaje(s.totalVendido, s.totalAsignado)} alto="fina" className="w-20" />
                      <span className="text-xs text-muted-foreground">{s.totalVendido}/{s.totalAsignado} vendidas</span>
                    </div>
                  </div>
                  <Insignia tono="aviso">{pendientesTitular(s)} pendientes</Insignia>
                </div>
              ))}
            </div>
            <div className="border-t border-border px-4 py-3">
              <Button variant="outline" className="w-full text-aviso hover:text-aviso" onClick={() => setConfirmar("recordatorio")}>
                <Bell /> Enviar recordatorio a todos ({conPendientes.length})
              </Button>
            </div>
          </>
        )}
      </SeccionPlegable>

      <SeccionPlegable icono={<Euro className="h-4 w-4 shrink-0 text-marca" />}
        titulo={<>Socios listos para entregar dinero
          {listos.length > 0 && <Insignia tono="exito">{listos.length}</Insignia>}</>}>
        {listos.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-muted-foreground">No hay socios pendientes de entrega de dinero</p>
        ) : (
          <>
            <div className="divide-y divide-border">
              {listos.map(s => (
                <div key={s.clave} className="flex items-center justify-between gap-2 px-4 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{s.nombre}</p>
                    <p className="text-xs text-muted-foreground">{s.totalVendido} papeletas vendidas</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-black text-marca">{euros(importeTitular(s, loterias))}</p>
                    <Insignia tono="info">Pendiente entrega</Insignia>
                  </div>
                </div>
              ))}
            </div>
            <div className="border-t border-border px-4 py-3">
              <Button className="w-full" onClick={() => setConfirmar("entregados")} disabled={entregarVarios.isPending}>
                <CheckCircle2 /> {entregarVarios.isPending ? "Procesando..." : `Marcar todos como entregados (${listos.length})`}
              </Button>
            </div>
          </>
        )}
      </SeccionPlegable>

      <SeccionPlegable icono={<ClipboardList className="h-4 w-4 shrink-0 text-muted-foreground" />}
        titulo={<>Tabla de estado por socio</>}>
        <TablaTitulares titulares={titulares} />
      </SeccionPlegable>

      <DialogoConfirmar
        abierto={confirmar === "recordatorio"}
        mensaje={`¿Enviar notificación de recordatorio a ${conPendientes.length} socio(s) con papeletas pendientes?`}
        textoConfirmar="Enviar"
        variante="normal"
        onConfirmar={enviarRecordatorios}
        onCancelar={() => setConfirmar(null)}
      />
      <DialogoConfirmar
        abierto={confirmar === "entregados"}
        mensaje={`¿Marcar ${listos.length} socio(s) que ya vendieron todo como entregados?`}
        textoConfirmar="Marcar todos"
        variante="normal"
        onConfirmar={marcarEntregados}
        onCancelar={() => setConfirmar(null)}
      />
    </div>
  );
}
