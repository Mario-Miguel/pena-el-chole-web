import { useMemo, useState } from "react";
import { ArrowLeft, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog, EmptyState, StatusBadge } from "@/shared/ui";
import { euros } from "@/shared/lib/format";
import { BeerPayments } from "../api";
import {
  accountsWithActivity, accountDebt, paymentDifference, memberIdFromKey, defaultNote, paymentsByAccount,
} from "../logic";
import type { BeerPayment, BeerAccount, PaymentMode } from "../types";
import { PaymentForm, initialAmount, type PaymentDraft } from "./PaymentForm";
import { AccountCard } from "./AccountCard";
import { notifyFailure } from "@/shared/lib/toasts";

interface BeerAccountsProps {
  abierto: boolean;
  onCambiar: (abierto: boolean) => void;
  cuentas: readonly BeerAccount[];
  /** Pagos sin archivar. */
  pagos: readonly BeerPayment[];
  precio: number;
  puedeGestionar: boolean;
}

/** Diálogo de cuentas: lista de deudas y, al elegir una, el formulario de pago. */
export function BeerAccounts({ abierto, onCambiar, cuentas, pagos, precio, puedeGestionar }: BeerAccountsProps) {
  const [seleccion, setSeleccion] = useState<BeerAccount | null>(null);
  const [borrador, setBorrador] = useState<PaymentDraft>({ modo: "sumar", importe: "", notas: "" });
  const crearPago = BeerPayments.useCreate();

  const conMovimiento = useMemo(() => accountsWithActivity(cuentas, precio), [cuentas, precio]);
  const porCuenta = useMemo(() => paymentsByAccount(pagos), [pagos]);
  const totalDeuda = conMovimiento.reduce((s, c) => s + accountDebt(c, precio), 0);

  const abrirPago = (cuenta: BeerAccount, modo: PaymentMode) => {
    if (!puedeGestionar) return;
    setSeleccion(cuenta);
    setBorrador({ modo, importe: initialAmount(modo, cuenta, precio), notas: "" });
  };

  const confirmar = async () => {
    if (!seleccion || borrador.importe === "") return;
    const diferencia = paymentDifference(borrador.modo, parseFloat(borrador.importe) || 0, seleccion.pagado);
    try {
      if (diferencia !== 0) {
        await crearPago.mutateAsync({
          integrante_id: memberIdFromKey(seleccion.id),
          importe: diferencia,
          fecha: new Date().toISOString(),
          notas: borrador.notas.trim() || defaultNote(borrador.modo),
        });
      }
      setSeleccion(null);
    } catch (e) {
      notifyFailure(e, "No se pudo guardar el pago");
    }
  };

  const cerrar = (v: boolean) => { if (!v) setSeleccion(null); onCambiar(v); };

  // Al cerrar se vuelve a la lista. La cuenta elegida se refresca con los datos nuevos.
  const cuentaForm = seleccion && (cuentas.find(c => c.id === seleccion.id) ?? seleccion);

  return (
    <ResponsiveDialog
      open={abierto}
      onOpenChange={cerrar}
      width="lg"
      title={cuentaForm
        ? `${borrador.modo === "set" ? "Corregir pagado" : "Registrar pago"} — ${cuentaForm.nombre}`
        : <span className="flex items-center gap-2"><Wallet className="h-5 w-5 text-brand" /> Cuentas de cerveza</span>}
      footer={cuentaForm ? <>
        <Button variant="outline" onClick={() => setSeleccion(null)}><ArrowLeft /> Volver</Button>
        <Button onClick={confirmar} disabled={borrador.importe === "" || crearPago.isPending}
          className={borrador.modo === "restar" ? "bg-warning text-warning-foreground hover:bg-warning/90"
            : borrador.modo === "set" ? "bg-info text-info-foreground hover:bg-info/90" : undefined}>
          <Wallet /> Confirmar
        </Button>
      </> : undefined}
    >
      {cuentaForm ? (
        <PaymentForm cuenta={cuentaForm} precio={precio} borrador={borrador} onCambiar={setBorrador} />
      ) : conMovimiento.length === 0 ? (
        <EmptyState icon={Wallet} title="Sin cuentas pendientes 🎉" />
      ) : (
        <div className="space-y-3 pb-2">
          <div className="flex justify-end">
            <StatusBadge tone="brand">{euros(totalDeuda)} pendiente</StatusBadge>
          </div>
          {conMovimiento.map(c => (
            <AccountCard key={c.id} cuenta={c} precio={precio} pagos={porCuenta[c.id] ?? []}
              puedeGestionar={puedeGestionar} onPago={abrirPago} />
          ))}
        </div>
      )}
    </ResponsiveDialog>
  );
}
