import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Campo, DialogoAdaptable, FilaCampos } from "@/shared/ui";
import { aNumero } from "@/shared/lib/formato";
import { Cuotas } from "@/features/finanzas/api";
import { Integrantes } from "../api";
import type { CategoriaIntegrante } from "../tipos";
import { CATEGORIAS, ETIQUETAS_CARGO, ORDEN_CARGOS } from "../logica";
import { avisarFallo } from "@/shared/lib/avisos";

const SIN_CARGO = "__sin_cargo__";

interface Formulario {
  nombre: string;
  categoria: CategoriaIntegrante;
  cargo: string;
  concepto: string;
  importe: string;
}

const formularioInicial = (): Formulario => ({
  nombre: "", categoria: "socios", cargo: "",
  concepto: `Cuota anual ${new Date().getFullYear()}`, importe: "50",
});

type Errores = Partial<Record<"nombre" | "categoria" | "importe", string>>;

function validar(f: Formulario): Errores {
  const e: Errores = {};
  if (!f.nombre.trim()) e.nombre = "El nombre es obligatorio";
  if (!f.categoria) e.categoria = "Selecciona una categoría";
  if (f.concepto.trim() && aNumero(f.importe) <= 0) e.importe = "El importe debe ser mayor que 0";
  return e;
}

interface DialogoNuevoSocioProps {
  abierto: boolean;
  onCerrar: () => void;
}

/** Alta de un miembro con, opcionalmente, su primera cuota (pendiente). */
export function DialogoNuevoSocio({ abierto, onCerrar }: DialogoNuevoSocioProps) {
  const [form, setForm] = useState<Formulario>(formularioInicial);
  const [errores, setErrores] = useState<Errores>({});
  const crearIntegrante = Integrantes.useCrear();
  const crearCuota = Cuotas.useCrear();
  const guardando = crearIntegrante.isPending || crearCuota.isPending;

  const cambiar = <K extends keyof Formulario>(campo: K, valor: Formulario[K]) => setForm(f => ({ ...f, [campo]: valor }));

  const cerrar = () => {
    setForm(formularioInicial());
    setErrores({});
    onCerrar();
  };

  const guardar = async () => {
    const e = validar(form);
    setErrores(e);
    if (Object.keys(e).length) return;
    try {
      const integrante = await crearIntegrante.mutateAsync({
        nombre: form.nombre.trim(),
        categoria: form.categoria,
        ...(form.categoria === "cargos" && form.cargo ? { cargo: form.cargo } : {}),
      });
      if (form.concepto.trim()) {
        await crearCuota.mutateAsync({
          integrante_id: integrante.id,
          integrante_nombre: integrante.nombre,
          concepto: form.concepto.trim(),
          importe: aNumero(form.importe),
          pagada: false,
        });
      }
      cerrar();
    } catch (err) {
      avisarFallo(err, "No se pudo guardar el miembro");
    }
  };

  return (
    <DialogoAdaptable
      abierto={abierto}
      onCambiar={a => { if (!a) cerrar(); }}
      titulo="Nuevo miembro"
      pie={<>
        <Button variant="outline" onClick={cerrar}>Cancelar</Button>
        <Button onClick={() => void guardar()} disabled={guardando}>{guardando ? "Guardando…" : "Guardar"}</Button>
      </>}
    >
      <div className="space-y-3">
        <Campo etiqueta="Nombre completo *" htmlFor="socio-nombre" error={errores.nombre}>
          <Input id="socio-nombre" value={form.nombre} onChange={e => cambiar("nombre", e.target.value)}
            aria-invalid={!!errores.nombre} />
        </Campo>
        <FilaCampos>
          <Campo etiqueta="Categoría" error={errores.categoria}>
            <Select value={form.categoria} onValueChange={v => setForm(f => ({ ...f, categoria: v, cargo: "" }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {CATEGORIAS.map(c => <SelectItem key={c.clave} value={c.clave}>{c.etiqueta}</SelectItem>)}
              </SelectContent>
            </Select>
          </Campo>
          {form.categoria === "cargos" && (
            <Campo etiqueta="Cargo">
              <Select value={form.cargo || SIN_CARGO} onValueChange={v => cambiar("cargo", v === SIN_CARGO ? "" : v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={SIN_CARGO}>Sin cargo</SelectItem>
                  {ORDEN_CARGOS.map(c => <SelectItem key={c} value={c}>{ETIQUETAS_CARGO[c]}</SelectItem>)}
                </SelectContent>
              </Select>
            </Campo>
          )}
        </FilaCampos>
        <FilaCampos>
          <Campo etiqueta="Concepto de la cuota" htmlFor="socio-concepto" ayuda="Vacío: no se crea cuota.">
            <Input id="socio-concepto" value={form.concepto} onChange={e => cambiar("concepto", e.target.value)} />
          </Campo>
          <Campo etiqueta="Importe (€)" htmlFor="socio-importe" error={errores.importe}>
            <Input id="socio-importe" type="number" inputMode="decimal" min={0} step="0.01" value={form.importe}
              onChange={e => cambiar("importe", e.target.value)} aria-invalid={!!errores.importe} />
          </Campo>
        </FilaCampos>
      </div>
    </DialogoAdaptable>
  );
}
