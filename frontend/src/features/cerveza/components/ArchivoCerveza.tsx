import { useState } from "react";
import { Archive, ChevronDown, Trash2 } from "lucide-react";
import { Seccion } from "@/shared/ui";
import { aNumero, euros } from "@/shared/lib/formato";
import { cn } from "@/lib/utils";
import type { ArchivoCerveza as Archivo } from "../tipos";

interface ArchivoCervezaProps {
  archivos: readonly Archivo[];
  puedeBorrar: boolean;
  onBorrar: (archivo: Archivo) => void;
}

const MEDALLAS = ["🥇", "🥈", "🥉"];

/** Resúmenes de los años archivados, plegados. */
export function ArchivoCerveza({ archivos, puedeBorrar, onBorrar }: ArchivoCervezaProps) {
  const [abierto, setAbierto] = useState(false);
  const [abiertos, setAbiertos] = useState<Record<string, boolean>>({});
  if (archivos.length === 0) return null;

  return (
    <div className="space-y-2">
      <button type="button" onClick={() => setAbierto(v => !v)}
        className="flex min-h-10 items-center gap-2 text-sm font-bold text-muted-foreground transition-colors hover:text-marca">
        <Archive className="h-4 w-4" />
        Archivo ({archivos.length} temporada{archivos.length !== 1 ? "s" : ""})
        <ChevronDown className={cn("h-4 w-4 transition-transform", abierto && "rotate-180")} />
      </button>

      {abierto && archivos.map(a => {
        const { datos } = a;
        const visible = !!abiertos[a.id];
        const entradas = [...(datos.entradas ?? [])].sort((x, y) => y.cervezas - x.cervezas);
        return (
          <Seccion key={a.id} sinRelleno>
            <div className="flex items-center gap-2 pr-2">
              <button type="button" onClick={() => setAbiertos(p => ({ ...p, [a.id]: !p[a.id] }))}
                className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-aviso/10 text-xs font-black text-aviso">{a.anio}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-foreground">Archivo cerveza {a.anio}</span>
                  {datos.total !== undefined && <span className="block text-xs text-muted-foreground">{datos.total} cervezas en total</span>}
                </span>
                <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", visible && "rotate-180")} />
              </button>
              {puedeBorrar && (
                <button type="button" onClick={() => onBorrar(a)} aria-label={`Eliminar archivo ${a.anio}`}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive">
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
            {visible && (
              <div className="space-y-1 border-t border-border px-4 pb-4 pt-2">
                {datos.resumen && <p className="whitespace-pre-wrap text-xs text-muted-foreground">{datos.resumen}</p>}
                {!!datos.precio && <p className="mb-2 text-xs text-muted-foreground">Precio: <b>{euros(datos.precio)}/cerveza</b></p>}
                {entradas.map((e, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 border-b border-border pb-1 text-sm text-muted-foreground last:border-0">
                    <span className="flex min-w-0 items-center gap-1.5">
                      {e.cervezas > 0 && i < 3 && <span>{MEDALLAS[i]}</span>}
                      <span className="truncate">{e.nombre}</span>
                    </span>
                    <span className="shrink-0 font-semibold">{e.cervezas} 🍺 · {euros(aNumero(e.cervezas) * aNumero(datos.precio))}</span>
                  </div>
                ))}
              </div>
            )}
          </Seccion>
        );
      })}
    </div>
  );
}
