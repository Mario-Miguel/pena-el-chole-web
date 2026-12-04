import { useState } from "react";
import { Calendar, ChevronDown, ChevronUp, Edit2, Lock, LockOpen, Plus, Ticket, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Insignia } from "@/shared/ui";
import { euros, fechaCorta } from "@/shared/lib/formato";
import { cn } from "@/lib/utils";
import { Loterias } from "../../api";
import { estaVencida, precioPapeleta, sumar } from "../../logica";
import type { Loteria, TalonarioLoteria } from "../../tipos";
import { DialogoAsignar } from "../asignar/DialogoAsignar";
import { InsigniaEstadoLoteria } from "../InsigniaEstado";
import { ListaTalonarios } from "./ListaTalonarios";
import { ResumenPanel } from "./ResumenPanel";
import type { Integrante } from "@/features/integrantes/tipos";
import { avisarError } from "@/shared/lib/avisos";

interface PanelLoteriaProps {
  loteria: Loteria;
  /** Todos los talonarios de esta lotería. */
  talonarios: TalonarioLoteria[];
  /** Los que se listan (filtrados por la búsqueda). */
  visibles: TalonarioLoteria[];
  integrantes: readonly Integrante[];
  puedeEditar: boolean;
  abiertoAlInicio?: boolean;
  onEditar: (loteria: Loteria) => void;
  onEliminar: (loteria: Loteria) => void;
}

/** Tarjeta desplegable de una campaña en la pestaña Gestión. */
export function PanelLoteria({ loteria, talonarios, visibles, integrantes, puedeEditar, abiertoAlInicio = false, onEditar, onEliminar }: PanelLoteriaProps) {
  const [abierto, setAbierto] = useState(abiertoAlInicio);
  const [asignando, setAsignando] = useState(false);
  const actualizar = Loterias.useActualizar();
  const asignadas = sumar(talonarios, "cantidad_asignada");
  const vendidas = sumar(talonarios, "cantidad_vendida");
  const limite = loteria.total_papeletas || 0;
  const sobrepasado = limite > 0 && asignadas > limite;
  const vencida = estaVencida(loteria);
  const activa = loteria.estado === "activa";

  const alternarEstado = async () => {
    try {
      await actualizar.mutateAsync({ id: loteria.id, cambios: { estado: activa ? "cerrada" : "activa" } });
    } catch (err) {
      avisarError(err);
    }
  };

  return (
    <section className={cn("overflow-hidden rounded-2xl border bg-card shadow-sm", sobrepasado ? "border-destructive/40" : "border-border")}>
      <button type="button" onClick={() => setAbierto(o => !o)} aria-expanded={abierto}
        className="flex w-full items-center justify-between gap-2 px-4 py-4 text-left transition-colors hover:bg-muted/50">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-marca">
            <Ticket className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-foreground">{loteria.nombre}</p>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-xs text-muted-foreground">{euros(loteria.precio_participacion)}/papeleta</span>
              {loteria.numero_que_se_juega && <Insignia tono="marca">🎫 Nº {loteria.numero_que_se_juega}</Insignia>}
              {loteria.fecha_limite && (
                <span className={cn("flex items-center gap-0.5 text-xs", vencida ? "text-destructive" : "text-aviso")}>
                  <Calendar className="h-3 w-3" />
                  {fechaCorta(loteria.fecha_limite)}{vencida && " (vencida)"}
                </span>
              )}
              <InsigniaEstadoLoteria estado={loteria.estado} />
              {sobrepasado && <Insignia tono="peligro">⚠ Sobreasignado</Insignia>}
            </div>
            <p className="mt-1 text-xs text-muted-foreground sm:hidden">
              <strong className="text-marca">{euros(vendidas * precioPapeleta(loteria))}</strong> · {vendidas}/{asignadas} vendidas
            </p>
          </div>
        </div>
        <div className="ml-2 flex shrink-0 items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-black text-marca">{euros(vendidas * precioPapeleta(loteria))}</p>
            <p className="text-[11px] text-muted-foreground">{vendidas}/{asignadas} vendidas</p>
            {limite > 0 && <p className="text-[11px] text-muted-foreground">{asignadas}/{limite} asignadas</p>}
          </div>
          {abierto ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
        </div>
      </button>

      {abierto && (
        <div className="space-y-4 border-t border-border px-4 pb-5 pt-4">
          <ResumenPanel loteria={loteria} asignadas={asignadas} vendidas={vendidas} />
          <ListaTalonarios loteria={loteria} talonarios={visibles} todos={talonarios} puedeEditar={puedeEditar} />
          {puedeEditar && (
            <div className="flex flex-wrap gap-2 border-t border-border pt-4 [&>*]:flex-1 sm:[&>*]:flex-none">
              <Button onClick={() => setAsignando(true)}><Plus /> Asignar talonarios</Button>
              <Button variant="outline" onClick={() => onEditar(loteria)}><Edit2 /> Editar</Button>
              <Button variant="outline" onClick={alternarEstado} disabled={actualizar.isPending}>
                {activa ? <><Lock /> Cerrar</> : <><LockOpen /> Reabrir</>}
              </Button>
              <Button variant="outline" className="text-destructive hover:text-destructive" onClick={() => onEliminar(loteria)}>
                <Trash2 /> Eliminar
              </Button>
            </div>
          )}
        </div>
      )}

      {puedeEditar && (
        <DialogoAsignar abierto={asignando} onCambiar={setAsignando} loteria={loteria} talonarios={talonarios} integrantes={integrantes} />
      )}
    </section>
  );
}
