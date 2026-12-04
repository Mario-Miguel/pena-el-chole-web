import { BarraProgreso, Insignia, TablaAdaptable, type Columna } from "@/shared/ui";
import { pendientesTitular, porcentaje, type ResumenTitular } from "../../logica";

const COLUMNAS: Columna<ResumenTitular>[] = [
  { clave: "nombre", titulo: "Socio", movil: "titulo", celda: s => <span className="font-semibold">{s.nombre}</span> },
  { clave: "asig", titulo: "Asig.", alinear: "centro", celda: s => s.totalAsignado },
  { clave: "vend", titulo: "Vend.", alinear: "centro", celda: s => <span className="font-bold text-info">{s.totalVendido}</span> },
  { clave: "pend", titulo: "Pend.", alinear: "centro", celda: s => <span className="font-bold text-aviso">{Math.max(0, pendientesTitular(s))}</span> },
  {
    clave: "pct", titulo: "%", celda: s => {
      const pct = porcentaje(s.totalVendido, s.totalAsignado);
      return (
        <span className="flex items-center gap-1">
          <BarraProgreso pct={pct} alto="fina" className="min-w-10 flex-1" />
          <span className="w-9 text-right text-muted-foreground">{pct}%</span>
        </span>
      );
    },
  },
  {
    clave: "estado", titulo: "Estado", alinear: "centro", celda: s =>
      s.totalEntregado === s.talonarios.length ? <Insignia tono="exito">✓</Insignia>
        : Math.max(0, pendientesTitular(s)) === 0 ? <Insignia tono="info">Vend. todo</Insignia>
          : <Insignia tono="aviso">Pendiente</Insignia>,
  },
];

/** Estado de ventas de cada titular. */
export function TablaTitulares({ titulares }: { titulares: readonly ResumenTitular[] }) {
  return <TablaAdaptable filas={titulares} columnas={COLUMNAS} claveFila={s => s.clave} />;
}
