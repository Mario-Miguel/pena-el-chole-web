import { useEffect, useState } from "react";
import { CheckCircle2, Clock, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { StatusBadge, Section } from "@/shared/ui";
import { euros, shortDate } from "@/shared/lib/format";
import { notify, TicketBooks } from "../../api";
import { profitPerSlip, isExpired, zeroPadded, slipPrice, isCompleted } from "../../logic";
import type { Lottery, TicketBook } from "../../types";
import { SoldPicker } from "../ticketbook/SoldPicker";
import { notifyError } from "@/shared/lib/toasts";

interface MyTicketBookProps {
  talonario: TicketBook;
  loteria: Lottery | undefined;
}

/** Talonario del socio conectado: sus números y el registro de lo que ha vendido. */
export function MyTicketBook({ talonario: t, loteria }: MyTicketBookProps) {
  const [vendidas, setVendidas] = useState(t.cantidad_vendida || 0);
  const [guardado, setGuardado] = useState(false);
  const actualizar = TicketBooks.useUpdate();
  const precio = slipPrice(loteria);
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
      await actualizar.mutateAsync({ id: t.id, changes: { cantidad_vendida: vendidas } });
    } catch (err) {
      notifyError(err);
      return;
    }
    if (isCompleted(t, vendidas)) {
      notify(
        `🎫 ${t.integrante_nombre} ha vendido todos sus números`,
        `${t.integrante_nombre} ha completado la venta de las ${asignadas} participaciones (Nº ${t.numeros_inicio}–${t.numeros_fin}) de la lotería "${loteria?.nombre || ""}".`,
      );
    }
    setGuardado(true);
    toast.success("Ventas guardadas");
  };

  const estado = t.entregado ? <StatusBadge tone="success">✓ Entregado</StatusBadge>
    : isExpired(loteria) ? <StatusBadge tone="danger">⚠ Vencida</StatusBadge>
      : loteria?.fecha_limite ? (
        <span className="flex items-center gap-1 text-xs font-semibold text-warning">
          <Clock className="h-3.5 w-3.5" /> Límite: {shortDate(loteria.fecha_limite)}
        </span>
      ) : null;

  return (
    <Section>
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
                <p className="text-xl font-black text-brand">{loteria.numero_que_se_juega}</p>
              </div>
            )}
          </div>
        )}

        <div className="rounded-xl bg-primary/5 p-3 text-center">
          <p className="mb-1 text-xs text-muted-foreground">Tus números de participación</p>
          <p className="text-2xl font-black tabular-nums text-brand">{zeroPadded(t.numeros_inicio)} – {zeroPadded(t.numeros_fin)}</p>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-muted p-3">
            <p className="text-sm font-black text-info">{vendidas}</p>
            <p className="text-[11px] text-muted-foreground">Vendidas</p>
          </div>
          <div className="rounded-xl bg-muted p-3">
            <p className="text-sm font-black text-brand">{euros(recaudado)}</p>
            <p className="text-[11px] text-muted-foreground">Recaudado</p>
          </div>
          <div className="rounded-xl bg-muted p-3">
            <p className="text-sm font-black text-success">{euros(vendidas * profitPerSlip(loteria))}</p>
            <p className="text-[11px] text-muted-foreground">Beneficio peña</p>
          </div>
        </div>

        {!t.entregado && (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-muted-foreground">¿Cuántas has vendido?</p>
            <SoldPicker valor={vendidas} onCambiar={setVendidas} max={asignadas} />
            <Button className="w-full" onClick={guardar} disabled={actualizar.isPending}>
              {guardado ? <><CheckCircle2 /> Guardado</> : <><Save /> Guardar ({vendidas} vendidas)</>}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              Quedan <strong>{pendientes}</strong> sin vender · Total a entregar: <strong>{euros(recaudado)}</strong>
            </p>
          </div>
        )}
      </div>
    </Section>
  );
}
