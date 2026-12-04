import { useEffect, useState } from "react";
import { CheckCircle2, Clock, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Insignia, Seccion } from "@/shared/ui";
import { euros, fechaCorta } from "@/shared/lib/formato";
import { notificar, Talonarios } from "../../api";
import { beneficioPorPapeleta, estaVencida, numeroConCeros, precioPapeleta, seCompleta } from "../../logica";
import type { Loteria, TalonarioLoteria } from "../../tipos";
import { SelectorVendidas } from "../talonario/SelectorVendidas";
import { avisarError } from "@/shared/lib/avisos";

interface MiTalonarioProps {
  talonario: TalonarioLoteria;
  loteria: Loteria | undefined;
}

/** Talonario del socio conectado: sus números y el registro de lo que ha vendido. */
export function MiTalonario({ talonario: t, loteria }: MiTalonarioProps) {
  const [vendidas, setVendidas] = useState(t.cantidad_vendida || 0);
  const [guardado, setGuardado] = useState(false);
  const actualizar = Talonarios.useActualizar();
  const precio = precioPapeleta(loteria);
  const asignadas = t.cantidad_asignada || 0;
  const recaudado = vendidas * precio;
  const pendientes = Math.max(0, asignadas - vendidas);

  // Si cambian los datos en el servidor (otro dispositivo, gestión), se recogen.
  useEffect(() => { setVendidas(t.cantidad_vendida || 0); }, [t.cantidad_vendida]);

  useEffect(() => {
    if (!guardado) return;
    const id = setTimeout(() => setGuardado(false), 2000);
    return () => clearTimeout(id);
  }, [guardado]);

  const guardar = async () => {
    try {
      await actualizar.mutateAsync({ id: t.id, cambios: { cantidad_vendida: vendidas } });
    } catch (err) {
      avisarError(err);
      return;
    }
    if (seCompleta(t, vendidas)) {
      notificar(
        `🎫 ${t.integrante_nombre} ha vendido todos sus números`,
        `${t.integrante_nombre} ha completado la venta de las ${asignadas} participaciones (Nº ${t.numeros_inicio}–${t.numeros_fin}) de la lotería "${loteria?.nombre || ""}".`,
      );
    }
    setGuardado(true);
    toast.success("Ventas guardadas");
  };

  const estado = t.entregado ? <Insignia tono="exito">✓ Entregado</Insignia>
    : estaVencida(loteria) ? <Insignia tono="peligro">⚠ Vencida</Insignia>
      : loteria?.fecha_limite ? (
        <span className="flex items-center gap-1 text-xs font-semibold text-aviso">
          <Clock className="h-3.5 w-3.5" /> Límite: {fechaCorta(loteria.fecha_limite)}
        </span>
      ) : null;

  return (
    <Seccion>
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-bold text-foreground">{loteria?.nombre || "Lotería"}</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">{euros(precio)} por participación · {asignadas} asignadas</p>
          </div>
          <div className="shrink-0">{estado}</div>
        </div>

        {(loteria?.numero_que_se_juega || loteria?.imagen_papeleta_url) && (
          <div className="flex items-center gap-3">
            {loteria.imagen_papeleta_url && (
              <img src={loteria.imagen_papeleta_url} alt="Papeleta" className="h-14 rounded-lg border border-border object-contain" />
            )}
            {loteria.numero_que_se_juega && (
              <div>
                <p className="text-[11px] text-muted-foreground">Número que se juega</p>
                <p className="text-xl font-black text-marca">{loteria.numero_que_se_juega}</p>
              </div>
            )}
          </div>
        )}

        <div className="rounded-xl bg-primary/5 p-3 text-center">
          <p className="mb-1 text-xs text-muted-foreground">Tus números de participación</p>
          <p className="text-2xl font-black tabular-nums text-marca">{numeroConCeros(t.numeros_inicio)} – {numeroConCeros(t.numeros_fin)}</p>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-muted p-3">
            <p className="text-sm font-black text-info">{vendidas}</p>
            <p className="text-[11px] text-muted-foreground">Vendidas</p>
          </div>
          <div className="rounded-xl bg-muted p-3">
            <p className="text-sm font-black text-marca">{euros(recaudado)}</p>
            <p className="text-[11px] text-muted-foreground">Recaudado</p>
          </div>
          <div className="rounded-xl bg-muted p-3">
            <p className="text-sm font-black text-exito">{euros(vendidas * beneficioPorPapeleta(loteria))}</p>
            <p className="text-[11px] text-muted-foreground">Beneficio peña</p>
          </div>
        </div>

        {!t.entregado && (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-muted-foreground">¿Cuántas has vendido?</p>
            <SelectorVendidas valor={vendidas} onCambiar={setVendidas} max={asignadas} />
            <Button className="w-full" onClick={guardar} disabled={actualizar.isPending}>
              {guardado ? <><CheckCircle2 /> Guardado</> : <><Save /> Guardar ({vendidas} vendidas)</>}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              Quedan <strong>{pendientes}</strong> sin vender · Total a entregar: <strong>{euros(recaudado)}</strong>
            </p>
          </div>
        )}
      </div>
    </Seccion>
  );
}
