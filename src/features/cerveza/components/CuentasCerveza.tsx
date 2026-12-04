import { useMemo, useState } from "react";
import { ArrowLeft, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DialogoAdaptable, EstadoVacio, Insignia } from "@/shared/ui";
import { euros } from "@/shared/lib/formato";
import { PagosCerveza } from "../api";
import {
  cuentasConMovimiento, deudaCuenta, diferenciaPago, integranteIdDeClave, notaPorDefecto, pagosPorCuenta,
} from "../logica";
import type { CervezaPago, CuentaCerveza, ModoPago } from "../tipos";
import { FormPago, importeInicial, type BorradorPago } from "./FormPago";
import { TarjetaCuenta } from "./TarjetaCuenta";
import { avisarFallo } from "@/shared/lib/avisos";

interface CuentasCervezaProps {
  abierto: boolean;
  onCambiar: (abierto: boolean) => void;
  cuentas: readonly CuentaCerveza[];
  /** Pagos sin archivar. */
  pagos: readonly CervezaPago[];
  precio: number;
  puedeGestionar: boolean;
}

/** Diálogo de cuentas: lista de deudas y, al elegir una, el formulario de pago. */
export function CuentasCerveza({ abierto, onCambiar, cuentas, pagos, precio, puedeGestionar }: CuentasCervezaProps) {
  const [seleccion, setSeleccion] = useState<CuentaCerveza | null>(null);
  const [borrador, setBorrador] = useState<BorradorPago>({ modo: "sumar", importe: "", notas: "" });
  const crearPago = PagosCerveza.useCrear();

  const conMovimiento = useMemo(() => cuentasConMovimiento(cuentas, precio), [cuentas, precio]);
  const porCuenta = useMemo(() => pagosPorCuenta(pagos), [pagos]);
  const totalDeuda = conMovimiento.reduce((s, c) => s + deudaCuenta(c, precio), 0);

  const abrirPago = (cuenta: CuentaCerveza, modo: ModoPago) => {
    if (!puedeGestionar) return;
    setSeleccion(cuenta);
    setBorrador({ modo, importe: importeInicial(modo, cuenta, precio), notas: "" });
  };

  const confirmar = async () => {
    if (!seleccion || borrador.importe === "") return;
    const diferencia = diferenciaPago(borrador.modo, parseFloat(borrador.importe) || 0, seleccion.pagado);
    try {
      if (diferencia !== 0) {
        await crearPago.mutateAsync({
          integrante_id: integranteIdDeClave(seleccion.id),
          importe: diferencia,
          fecha: new Date().toISOString(),
          notas: borrador.notas.trim() || notaPorDefecto(borrador.modo),
        });
      }
      setSeleccion(null);
    } catch (e) {
      avisarFallo(e, "No se pudo guardar el pago");
    }
  };

  const cerrar = (v: boolean) => { if (!v) setSeleccion(null); onCambiar(v); };

  // Al cerrar se vuelve a la lista. La cuenta elegida se refresca con los datos nuevos.
  const cuentaForm = seleccion && (cuentas.find(c => c.id === seleccion.id) ?? seleccion);

  return (
    <DialogoAdaptable
      abierto={abierto}
      onCambiar={cerrar}
      ancho="lg"
      titulo={cuentaForm
        ? `${borrador.modo === "set" ? "Corregir pagado" : "Registrar pago"} — ${cuentaForm.nombre}`
        : <span className="flex items-center gap-2"><Wallet className="h-5 w-5 text-marca" /> Cuentas de cerveza</span>}
      pie={cuentaForm ? <>
        <Button variant="outline" onClick={() => setSeleccion(null)}><ArrowLeft /> Volver</Button>
        <Button onClick={confirmar} disabled={borrador.importe === "" || crearPago.isPending}
          className={borrador.modo === "restar" ? "bg-aviso text-aviso-foreground hover:bg-aviso/90"
            : borrador.modo === "set" ? "bg-info text-info-foreground hover:bg-info/90" : undefined}>
          <Wallet /> Confirmar
        </Button>
      </> : undefined}
    >
      {cuentaForm ? (
        <FormPago cuenta={cuentaForm} precio={precio} borrador={borrador} onCambiar={setBorrador} />
      ) : conMovimiento.length === 0 ? (
        <EstadoVacio icono={Wallet} titulo="Sin cuentas pendientes 🎉" />
      ) : (
        <div className="space-y-3 pb-2">
          <div className="flex justify-end">
            <Insignia tono="marca">{euros(totalDeuda)} pendiente</Insignia>
          </div>
          {conMovimiento.map(c => (
            <TarjetaCuenta key={c.id} cuenta={c} precio={precio} pagos={porCuenta[c.id] ?? []}
              puedeGestionar={puedeGestionar} onPago={abrirPago} />
          ))}
        </div>
      )}
    </DialogoAdaptable>
  );
}
