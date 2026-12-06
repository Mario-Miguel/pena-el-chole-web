import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useIsMobileScreen } from "@/shared/hooks/useMediaQuery";

export interface Column<T> {
  key: string;
  title: ReactNode;
  cell: (fila: T) => ReactNode;
  align?: "left" | "right" | "center";
  /** En móvil: "title" va arriba en grande, "hidden" no se muestra; el resto en pares etiqueta/valor. */
  mobile?: "title" | "hidden";
  className?: string;
}

interface ResponsiveTableProps<T> {
  rows: readonly T[];
  columns: readonly Column<T>[];
  rowKey: (fila: T) => string;
  onRowClick?: (fila: T) => void;
  /** Acciones por fila (botones). En móvil van al pie de la tarjeta. */
  actions?: (fila: T) => ReactNode;
  empty?: ReactNode;
  footer?: ReactNode;
}

const ALINEAR = { left: "text-left", right: "text-right", center: "text-center" } as const;

/**
 * Tabla en escritorio y lista de tarjetas en móvil, con las mismas columnas.
 * Evita las tablas con scroll horizontal en el móvil.
 */
export function ResponsiveTable<T>({ rows, columns, rowKey, onRowClick, actions, empty, footer }: ResponsiveTableProps<T>) {
  const esMovil = useIsMobileScreen();
  if (rows.length === 0 && empty) return <>{empty}</>;

  if (esMovil) {
    const titulo = columns.find(c => c.mobile === "title");
    const resto = columns.filter(c => c.mobile !== "title" && c.mobile !== "hidden");
    return (
      <div className="divide-y divide-border">
        {rows.map(f => (
          <div key={rowKey(f)} className={cn("space-y-2 px-4 py-3", onRowClick && "cursor-pointer active:bg-muted")}
            onClick={onRowClick && (() => onRowClick(f))}>
            {titulo && <div className="font-semibold text-foreground">{titulo.cell(f)}</div>}
            <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
              {resto.map(c => (
                <div key={c.key} className="min-w-0">
                  <dt className="text-[11px] text-muted-foreground">{c.title}</dt>
                  <dd className="truncate">{c.cell(f)}</dd>
                </div>
              ))}
            </dl>
            {actions && <div className="flex flex-wrap justify-end gap-2" onClick={e => e.stopPropagation()}>{actions(f)}</div>}
          </div>
        ))}
        {footer && <div className="px-4 py-3 text-sm font-semibold">{footer}</div>}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-xs text-muted-foreground">
            {columns.map(c => (
              <th key={c.key} className={cn("px-4 py-2 font-semibold", ALINEAR[c.align ?? "left"], c.className)}>{c.title}</th>
            ))}
            {actions && <th className="px-4 py-2" />}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map(f => (
            <tr key={rowKey(f)} className={cn("hover:bg-muted/50", onRowClick && "cursor-pointer")} onClick={onRowClick && (() => onRowClick(f))}>
              {columns.map(c => (
                <td key={c.key} className={cn("px-4 py-2.5", ALINEAR[c.align ?? "left"], c.className)}>{c.cell(f)}</td>
              ))}
              {actions && <td className="px-4 py-2 text-right" onClick={e => e.stopPropagation()}><div className="flex justify-end gap-1">{actions(f)}</div></td>}
            </tr>
          ))}
        </tbody>
        {footer && <tfoot><tr className="border-t-2 border-border font-semibold"><td colSpan={columns.length + (actions ? 1 : 0)} className="px-4 py-2.5">{footer}</td></tr></tfoot>}
      </table>
    </div>
  );
}
