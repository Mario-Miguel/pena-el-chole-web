import { useMemo, useState } from "react";
import { notificar, useCrearTalonarios } from "../../api";
import { planificarAutomatico, siguienteNumeroLibre, type ExternoAuto } from "../../logica";
import type { Loteria, TalonarioLoteria } from "../../tipos";
import type { Integrante } from "@/features/integrantes/tipos";

/** Socios a los que se pueden asignar talonarios. */
export const elegiblesLoteria = (integrantes: readonly Integrante[]) =>
  integrantes.filter(i => i.categoria === "socios" || i.categoria === "cargos");

/**
 * Estado del modo automático: talonarios de `ppp` papeletas, numerados de
 * seguido, con un contador por socio y por externo.
 */
export function useAsignacionAutomatica(loteria: Loteria, talonarios: readonly TalonarioLoteria[], integrantes: readonly Integrante[]) {
  const [papeletasPorTalonario, setPapeletasPorTalonario] = useState("");
  /** null = el primer número libre (se actualiza solo si cambian los talonarios). */
  const [primerNumero, setPrimerNumero] = useState<string | null>(null);
  const [porPersona, setPorPersona] = useState<Record<string, number>>({});
  // Externos (comercios, personas de fuera): se escriben a mano y reciben
  // talonarios igual que los socios.
  const [externos, setExternos] = useState<ExternoAuto[]>([]);
  const [nuevoExterno, setNuevoExterno] = useState({ nombre: "", contacto: "" });
  const crear = useCrearTalonarios();

  const elegibles = useMemo(() => elegiblesLoteria(integrantes), [integrantes]);
  const siguienteLibre = siguienteNumeroLibre(talonarios);
  const ppp = parseInt(papeletasPorTalonario) || 0;
  const inicio = (primerNumero !== null ? parseInt(primerNumero) : NaN) || siguienteLibre;
  const nDe = (id: string) => porPersona[id] ?? 0;

  const seleccionados = elegibles.filter(i => nDe(i.id) > 0);
  const externosSeleccionados = externos.filter(e => e.n > 0);
  const totalTalonarios = elegibles.reduce((s, i) => s + nDe(i.id), 0) + externos.reduce((s, e) => s + e.n, 0);
  const totalPapeletas = ppp > 0 ? totalTalonarios * ppp : 0;

  const setN = (id: string, n: number) => setPorPersona(p => ({ ...p, [id]: Math.max(0, n) }));
  const alternar = (id: string) => setPorPersona(p => ({ ...p, [id]: (p[id] ?? 0) > 0 ? 0 : 1 }));
  const todosSeleccionados = elegibles.length > 0 && seleccionados.length === elegibles.length;
  const alternarTodos = () => {
    if (todosSeleccionados) { setPorPersona({}); return; }
    const nuevo: Record<string, number> = {};
    elegibles.forEach(i => { nuevo[i.id] = nDe(i.id) || 1; });
    setPorPersona(nuevo);
  };

  const anadirExterno = () => {
    const nombre = nuevoExterno.nombre.trim();
    if (!nombre) return;
    const clave = nombre.toLowerCase();
    setExternos(prev => prev.some(e => e.nombre.toLowerCase() === clave)
      ? prev.map(e => e.nombre.toLowerCase() === clave ? { ...e, n: e.n + 1 } : e)
      : [...prev, { nombre, contacto: nuevoExterno.contacto.trim(), n: 1 }]);
    setNuevoExterno({ nombre: "", contacto: "" });
  };
  const setNExterno = (idx: number, n: number) => setExternos(p => p.map((e, i) => i === idx ? { ...e, n: Math.max(0, n) } : e));
  const quitarExterno = (idx: number) => setExternos(p => p.filter((_, i) => i !== idx));

  /** Crea los talonarios y avisa a cada socio. Lanza si falla. */
  const guardar = async () => {
    const socios = elegibles.map(integrante => ({ integrante, n: nDe(integrante.id) })).filter(s => s.n > 0);
    await crear.mutateAsync(planificarAutomatico({ loteriaId: loteria.id, papeletasPorTalonario: ppp, inicio, socios, externos }));
    socios.forEach(({ n }) => notificar(
      "🎫 Te han asignado talonario de lotería",
      `Se te han asignado ${n} talonario(s) de ${n * ppp} papeletas para la lotería "${loteria.nombre}".`,
    ));
    setPorPersona({});
    setExternos([]);
    setPrimerNumero(null);
  };

  return {
    papeletasPorTalonario, setPapeletasPorTalonario, ppp,
    primerNumero: primerNumero ?? String(siguienteLibre), setPrimerNumero, siguienteLibre, inicio,
    elegibles, nDe, setN, alternar, alternarTodos, todosSeleccionados, seleccionados,
    externos, externosSeleccionados, nuevoExterno, setNuevoExterno, anadirExterno, setNExterno, quitarExterno,
    totalTalonarios, totalPapeletas, finPrevista: inicio + totalPapeletas - 1,
    guardar, guardando: crear.isPending,
  };
}

export type AsignacionAutomatica = ReturnType<typeof useAsignacionAutomatica>;
