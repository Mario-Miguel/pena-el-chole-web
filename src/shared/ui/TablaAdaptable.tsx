import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useEsMovil } from "@/shared/hooks/useMediaQuery";

export interface Columna<T> {
  clave: string;
  titulo: ReactNode;
  celda: (fila: T) => ReactNode;
  alinear?: "izquierda" | "derecha" | "centro";
  /** En móvil: "titulo" va arriba en grande, "oculta" no se muestra; el resto en pares etiqueta/valor. */
  movil?: "titulo" | "oculta";
  className?: string;
}

interface TablaAdaptableProps<T> {
  filas: readonly T[];
  columnas: readonly Columna<T>[];
  claveFila: (fila: T) => string;
  onFila?: (fila: T) => void;
  /** Acciones por fila (botones). En móvil van al pie de la tarjeta. */
  acciones?: (fila: T) => ReactNode;
  vacio?: ReactNode;
  pie?: ReactNode;
}

const ALINEAR = { izquierda: "text-left", derecha: "text-right", centro: "text-center" } as const;

/**
 * Tabla en escritorio y lista de tarjetas en móvil, con las mismas columnas.
 * Evita las tablas con scroll horizontal en el móvil.
 */
export function TablaAdaptable<T>({ filas, columnas, claveFila, onFila, acciones, vacio, pie }: TablaAdaptableProps<T>) {
  const esMovil = useEsMovil();
  if (filas.length === 0 && vacio) return <>{vacio}</>;

  if (esMovil) {
    const titulo = columnas.find(c => c.movil === "titulo");
    const resto = columnas.filter(c => c.movil !== "titulo" && c.movil !== "oculta");
    return (
      <div className="divide-y divide-border">
        {filas.map(f => (
          <div key={claveFila(f)} className={cn("space-y-2 px-4 py-3", onFila && "cursor-pointer active:bg-muted")}
            onClick={onFila && (() => onFila(f))}>
            {titulo && <div className="font-semibold text-foreground">{titulo.celda(f)}</div>}
            <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
              {resto.map(c => (
                <div key={c.clave} className="min-w-0">
                  <dt className="text-[11px] text-muted-foreground">{c.titulo}</dt>
                  <dd className="truncate">{c.celda(f)}</dd>
                </div>
              ))}
            </dl>
            {acciones && <div className="flex flex-wrap justify-end gap-2" onClick={e => e.stopPropagation()}>{acciones(f)}</div>}
          </div>
        ))}
        {pie && <div className="px-4 py-3 text-sm font-semibold">{pie}</div>}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-xs text-muted-foreground">
            {columnas.map(c => (
              <th key={c.clave} className={cn("px-4 py-2 font-semibold", ALINEAR[c.alinear ?? "izquierda"], c.className)}>{c.titulo}</th>
            ))}
            {acciones && <th className="px-4 py-2" />}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {filas.map(f => (
            <tr key={claveFila(f)} className={cn("hover:bg-muted/50", onFila && "cursor-pointer")} onClick={onFila && (() => onFila(f))}>
              {columnas.map(c => (
                <td key={c.clave} className={cn("px-4 py-2.5", ALINEAR[c.alinear ?? "izquierda"], c.className)}>{c.celda(f)}</td>
              ))}
              {acciones && <td className="px-4 py-2 text-right" onClick={e => e.stopPropagation()}><div className="flex justify-end gap-1">{acciones(f)}</div></td>}
            </tr>
          ))}
        </tbody>
        {pie && <tfoot><tr className="border-t-2 border-border font-semibold"><td colSpan={columnas.length + (acciones ? 1 : 0)} className="px-4 py-2.5">{pie}</td></tr></tfoot>}
      </table>
    </div>
  );
}
