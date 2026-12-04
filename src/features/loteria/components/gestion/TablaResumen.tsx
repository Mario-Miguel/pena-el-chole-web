import { useMemo } from "react";
import { Euro } from "lucide-react";
import { Seccion, TablaAdaptable, type Columna } from "@/shared/ui";
import { euros } from "@/shared/lib/formato";
import { resumenLoteria } from "../../logica";
import type { Loteria, TalonarioLoteria } from "../../tipos";
import { InsigniaEstadoLoteria } from "../InsigniaEstado";

type Fila = ReturnType<typeof resumenLoteria>;

const COLUMNAS: Columna<Fila>[] = [
  { clave: "nombre", titulo: "Campaña", movil: "titulo", celda: f => <span className="font-semibold">{f.nombre}</span> },
  { clave: "estado", titulo: "Estado", alinear: "centro", celda: f => <InsigniaEstadoLoteria estado={f.estado} /> },
  { clave: "talonarios", titulo: "Talonarios", alinear: "centro", celda: f => f.total },
  { clave: "vendidas", titulo: "Vendidas", alinear: "centro", celda: f => <span className="font-bold text-info">{f.vendidas}</span> },
  { clave: "devueltas", titulo: "Devueltas", alinear: "centro", celda: f => <span className="font-bold text-aviso">{f.devueltas}</span> },
  { clave: "pendientes", titulo: "Pendientes", alinear: "centro", celda: f => <span className="font-bold text-destructive">{f.pendientes}</span> },
  { clave: "recaudado", titulo: "Recaudado", alinear: "derecha", celda: f => <span className="font-black text-marca">{euros(f.recaudado)}</span> },
  { clave: "entregados", titulo: "Entregados", alinear: "centro", celda: f => <span className="font-bold text-exito">{f.entregados}/{f.total}</span> },
];

/** Recaudación por campaña y total. */
export function TablaResumen({ loterias, talonarios }: { loterias: readonly Loteria[]; talonarios: readonly TalonarioLoteria[] }) {
  const filas = useMemo(() => loterias.map(l => resumenLoteria(l, talonarios)), [loterias, talonarios]);
  if (filas.length === 0) return null;
  const total = filas.reduce((s, f) => s + f.recaudado, 0);

  return (
    <Seccion sinRelleno
      titulo={<span className="flex items-center gap-2"><Euro className="h-4 w-4 text-marca" /> Resumen global de recaudación</span>}
      acciones={<span className="text-lg font-black text-marca">{euros(total)} total</span>}>
      <TablaAdaptable filas={filas} columnas={COLUMNAS} claveFila={f => f.id}
        pie={<div className="flex justify-between"><span className="font-black">TOTAL</span><span className="font-black text-marca">{euros(total)}</span></div>} />
    </Seccion>
  );
}
