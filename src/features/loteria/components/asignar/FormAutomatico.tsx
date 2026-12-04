import type { KeyboardEvent } from "react";
import { AlertTriangle, Check, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Campo, Contador, FilaCampos, Insignia } from "@/shared/ui";
import { cn } from "@/lib/utils";
import type { AsignacionAutomatica } from "./useAsignacionAutomatica";

interface FormAutomaticoProps {
  a: AsignacionAutomatica;
  loteriaId: string;
  nombresExternos: string[];
  /** Papeletas ya asignadas y límite de la campaña (0 = sin límite). */
  yaAsignadas: number;
  limite: number;
}

const plural = (n: number) => (n !== 1 ? "s" : "");

export function FormAutomatico({ a, loteriaId, nombresExternos, yaAsignadas, limite }: FormAutomaticoProps) {
  const totalSiGuardamos = yaAsignadas + a.totalPapeletas;
  const sobreasignado = limite > 0 && totalSiGuardamos > limite;
  const idLista = `externos-auto-${loteriaId}`;
  const alPulsarEnter = (e: KeyboardEvent) => { if (e.key === "Enter") a.anadirExterno(); };

  return (
    <div className="space-y-4">
      <FilaCampos>
        <Campo etiqueta="Papeletas por talonario" htmlFor="auto-ppp">
          <Input id="auto-ppp" type="number" min={1} value={a.papeletasPorTalonario} placeholder="Ej: 20"
            onFocus={e => e.target.select()} onChange={e => a.setPapeletasPorTalonario(e.target.value)} />
        </Campo>
        <Campo etiqueta="Primer número" htmlFor="auto-inicio" ayuda={`Libre: ${a.siguienteLibre}`}>
          <Input id="auto-inicio" type="number" min={1} value={a.primerNumero}
            onFocus={e => e.target.select()} onChange={e => a.setPrimerNumero(e.target.value)} />
        </Campo>
      </FilaCampos>

      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-muted-foreground">Personas y talonarios</span>
          <Button variant="link" size="sm" className="h-8 px-0 text-marca" onClick={a.alternarTodos}>
            {a.todosSeleccionados ? "Quitar todos" : "Añadir todos (×1)"}
          </Button>
        </div>
        <div className="max-h-64 divide-y divide-border overflow-y-auto rounded-xl border border-border bg-card">
          {a.elegibles.length === 0 && <p className="p-3 text-xs text-muted-foreground">No hay socios disponibles</p>}
          {a.elegibles.map(i => {
            const n = a.nDe(i.id);
            return (
              <div key={i.id} className={cn("flex items-center justify-between gap-2 px-3 py-1.5", n > 0 && "bg-primary/5")}>
                <button type="button" onClick={() => a.alternar(i.id)} className="flex min-h-8 min-w-0 flex-1 items-center gap-2 text-left">
                  <span className={cn("flex h-4 w-4 shrink-0 items-center justify-center rounded border-2",
                    n > 0 ? "border-primary bg-primary text-primary-foreground" : "border-input")}>
                    {n > 0 && <Check className="h-3 w-3" strokeWidth={4} />}
                  </span>
                  <span className={cn("truncate text-sm", n > 0 ? "font-semibold text-foreground" : "text-muted-foreground")}>{i.nombre}</span>
                </button>
                <Contador valor={n} onCambiar={v => a.setN(i.id, v)} etiqueta={`Talonarios de ${i.nombre}`} />
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <span className="block text-xs font-semibold text-muted-foreground">Externos (comercios, personas de fuera)</span>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input value={a.nuevoExterno.nombre} list={idLista} placeholder="Nombre" className="sm:flex-1"
            onChange={e => a.setNuevoExterno(p => ({ ...p, nombre: e.target.value }))} onKeyDown={alPulsarEnter} />
          <datalist id={idLista}>{nombresExternos.map(n => <option key={n} value={n} />)}</datalist>
          <div className="flex gap-2 sm:flex-1">
            <Input value={a.nuevoExterno.contacto} placeholder="Contacto (opcional)" className="flex-1"
              onChange={e => a.setNuevoExterno(p => ({ ...p, contacto: e.target.value }))} onKeyDown={alPulsarEnter} />
            <Button size="icon" onClick={a.anadirExterno} disabled={!a.nuevoExterno.nombre.trim()} aria-label="Añadir externo">
              <Plus />
            </Button>
          </div>
        </div>
        {a.externos.length > 0 && (
          <div className="divide-y divide-border rounded-xl border border-border bg-card">
            {a.externos.map((e, idx) => (
              <div key={e.nombre} className={cn("flex items-center justify-between gap-2 px-3 py-1.5", e.n > 0 && "bg-primary/5")}>
                <div className="min-w-0 flex-1">
                  <p className={cn("truncate text-sm", e.n > 0 ? "font-semibold text-foreground" : "text-muted-foreground")}>{e.nombre}</p>
                  {e.contacto && <p className="truncate text-xs text-muted-foreground">{e.contacto}</p>}
                </div>
                <Contador valor={e.n} onCambiar={v => a.setNExterno(idx, v)} etiqueta={`Talonarios de ${e.nombre}`} />
                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive"
                  onClick={() => a.quitarExterno(idx)} aria-label={`Quitar ${e.nombre}`}>
                  <X />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {a.totalPapeletas > 0 && (
        <div className={cn("space-y-1.5 rounded-lg p-3 text-xs",
          sobreasignado ? "border border-destructive/30 bg-destructive/10 text-destructive" : "bg-primary/5 text-muted-foreground")}>
          {sobreasignado && (
            <p className="flex items-center gap-1.5 font-bold">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              ¡Sobreasignación! Estás asignando {totalSiGuardamos - limite} papeletas más de las disponibles
            </p>
          )}
          <p className="font-semibold">Resumen de asignación:</p>
          <div className="space-y-0.5">
            {a.seleccionados.map(i => {
              const n = a.nDe(i.id);
              return <p key={i.id}>· <strong>{i.nombre}</strong>: {n} talonario{plural(n)} ({n * a.ppp} papeletas)</p>;
            })}
            {a.externosSeleccionados.map(e => (
              <p key={`ext-${e.nombre}`}>
                · <strong>{e.nombre}</strong> <Insignia tono="info">Externo</Insignia>: {e.n} talonario{plural(e.n)} ({e.n * a.ppp} papeletas)
              </p>
            ))}
          </div>
          <p className="border-t border-border pt-1">
            Total: <strong>{a.totalPapeletas}</strong> papeletas nuevas · Números: <strong>{a.inicio}</strong> → <strong>{a.finPrevista}</strong>
            {limite > 0 && <> · Quedaría: <strong>{totalSiGuardamos}/{limite}</strong></>}
          </p>
        </div>
      )}
    </div>
  );
}

/** true si se puede pulsar "Asignar" en el modo automático. */
export const puedeGuardarAutomatico = (a: AsignacionAutomatica, yaAsignadas: number, limite: number) =>
  !a.guardando && a.totalTalonarios > 0 && a.ppp > 0 && !(limite > 0 && yaAsignadas + a.totalPapeletas > limite);
