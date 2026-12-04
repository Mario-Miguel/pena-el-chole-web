import { useState } from "react";
import { CheckCircle2, Edit2, Hash, MoreVertical, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DialogoConfirmar, Insignia } from "@/shared/ui";
import { euros } from "@/shared/lib/formato";
import { cn } from "@/lib/utils";
import { Entregas, Talonarios } from "../../api";
import { pendientesTalonario, registroEntrega } from "../../logica";
import type { Loteria, TalonarioLoteria } from "../../tipos";
import { InsigniaEntrega } from "../InsigniaEstado";
import { DialogoDevolucion } from "./DialogoDevolucion";
import { DialogoNumeros } from "./DialogoNumeros";
import { DialogoVendidas } from "./DialogoVendidas";
import { avisarError } from "@/shared/lib/avisos";

interface FilaTalonarioProps {
  talonario: TalonarioLoteria;
  loteria: Loteria;
  precio: number;
  puedeEditar: boolean;
  /** Talonarios de la misma lotería (para renumerar). */
  talLoteria: readonly TalonarioLoteria[];
}

type Dialogo = "vendidas" | "numeros" | "devolucion" | "borrar" | null;

/** Un talonario dentro del grupo de su titular, con sus acciones de gestión. */
export function FilaTalonario({ talonario: t, loteria, precio, puedeEditar, talLoteria }: FilaTalonarioProps) {
  const [dialogo, setDialogo] = useState<Dialogo>(null);
  const actualizar = Talonarios.useActualizar();
  const borrar = Talonarios.useBorrar();
  const crearEntrega = Entregas.useCrear();
  const devueltas = t.cantidad_devuelta || 0;
  const pendientes = pendientesTalonario(t);
  const cerrar = (abierto: boolean) => { if (!abierto) setDialogo(null); };

  const alternarEntregado = async () => {
    const entregado = !t.entregado;
    try {
      await actualizar.mutateAsync({ id: t.id, cambios: { entregado } });
    } catch (err) {
      avisarError(err);
      return;
    }
    if (entregado) {
      // Copia en el historial de entregas (si falla, no se deshace la entrega)
      crearEntrega.mutateAsync(registroEntrega(t, loteria)).catch(() => {});
    }
  };

  const eliminar = async () => {
    try {
      await borrar.mutateAsync(t.id);
      setDialogo(null);
    } catch (err) {
      avisarError(err, "No se pudo eliminar");
    }
  };

  return (
    <div className="flex flex-col gap-2 border-b border-border py-3 last:border-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
          <span className="truncate">{t.integrante_nombre}</span>
          {t.externo && <Insignia tono="info">Externo</Insignia>}
        </p>
        {t.externo && t.contacto && <p className="truncate text-xs text-muted-foreground">{t.contacto}</p>}
        <p className="text-xs text-muted-foreground">
          Nº {t.numeros_inicio} – {t.numeros_fin} · {t.cantidad_asignada} asignadas{devueltas > 0 ? ` · ${devueltas} devueltas` : ""}
        </p>
      </div>

      <div className="flex items-center justify-between gap-2 sm:justify-end">
        <div className="text-left sm:text-right">
          <p className="text-sm font-bold tabular-nums text-foreground">{t.cantidad_vendida || 0}/{t.cantidad_asignada}</p>
          <p className="text-[11px] text-muted-foreground">{euros((t.cantidad_vendida || 0) * precio)} recaudado</p>
        </div>
        <div className="flex items-center gap-1">
          <InsigniaEntrega entregado={t.entregado} devuelto={t.devuelto} pendientes={pendientes} />
          {puedeEditar && (
            <>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setDialogo("vendidas")} aria-label="Editar vendidas" title="Editar vendidas">
                <Edit2 />
              </Button>
              <Button variant="ghost" size="icon" onClick={alternarEntregado} disabled={actualizar.isPending}
                className={cn("h-8 w-8", t.entregado ? "text-exito" : "text-muted-foreground")}
                aria-label={t.entregado ? "Marcar como no entregado" : "Marcar como entregado"}
                title={t.entregado ? "Marcar como no entregado" : "Marcar como entregado"}>
                <CheckCircle2 />
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Más acciones"><MoreVertical /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => setDialogo("numeros")}><Hash /> Editar números</DropdownMenuItem>
                  {pendientes > 0 && (
                    <DropdownMenuItem onSelect={() => setDialogo("devolucion")}><RotateCcw /> Registrar devolución</DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => setDialogo("borrar")} className="text-destructive focus:text-destructive">
                    <Trash2 /> Eliminar
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          )}
        </div>
      </div>

      {dialogo === "vendidas" && <DialogoVendidas abierto onCambiar={cerrar} talonario={t} loteria={loteria} precio={precio} />}
      {dialogo === "numeros" && <DialogoNumeros abierto onCambiar={cerrar} talonario={t} talLoteria={talLoteria} />}
      {dialogo === "devolucion" && <DialogoDevolucion abierto onCambiar={cerrar} talonario={t} />}
      <DialogoConfirmar
        abierto={dialogo === "borrar"}
        mensaje={`¿Eliminar el talonario de "${t.integrante_nombre}"?`}
        textoConfirmar="Eliminar"
        onConfirmar={eliminar}
        onCancelar={() => setDialogo(null)}
      />
    </div>
  );
}
