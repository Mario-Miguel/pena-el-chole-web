import { ArrowRightLeft, ChevronDown, MoreVertical, Plus, Trash2, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AvatarIntegrante, Insignia, fondoTono } from "@/shared/ui";
import { cn } from "@/lib/utils";
import type { Integrante } from "../tipos";
import { etiquetaCargo, type InfoCategoria } from "../logica";

interface CategoriaIntegrantesProps {
  categoria: InfoCategoria;
  integrantes: readonly Integrante[];
  abierta: boolean;
  onAlternar: () => void;
  puedeGestionar: boolean;
  avatarDe: (integranteId: string) => string | null | undefined;
  onAnadir: () => void;
  onPerfil: (i: Integrante) => void;
  onMover: (i: Integrante) => void;
  onEliminar: (i: Integrante) => void;
}

/** Tarjeta plegable con los integrantes de una categoría. */
export function CategoriaIntegrantes({
  categoria, integrantes, abierta, onAlternar, puedeGestionar, avatarDe, onAnadir, onPerfil, onMover, onEliminar,
}: CategoriaIntegrantesProps) {
  const idLista = `categoria-${categoria.clave}`;
  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="flex items-center gap-2 px-3 py-2.5 sm:px-4">
        <button type="button" onClick={onAlternar} aria-expanded={abierta} aria-controls={idLista}
          className="flex min-h-10 min-w-0 flex-1 items-center gap-3 text-left">
          <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-lg", fondoTono[categoria.tono])} aria-hidden>
            {categoria.emoji}
          </span>
          <h2 className="truncate text-base font-bold text-foreground">{categoria.etiqueta}</h2>
          <Insignia tono={categoria.tono}>{integrantes.length}</Insignia>
          <ChevronDown className={cn("ml-auto h-4 w-4 shrink-0 text-muted-foreground transition-transform", abierta && "rotate-180")} />
        </button>
        {puedeGestionar && (
          <Button size="icon" variant="ghost" onClick={onAnadir} aria-label={`Añadir a ${categoria.etiqueta}`}
            className="h-9 w-9 shrink-0 rounded-full">
            <Plus className="h-4 w-4" />
          </Button>
        )}
      </div>

      {abierta && (
        <div id={idLista} className="border-t border-border">
          {integrantes.length === 0 ? (
            <p className="px-5 py-6 text-center text-sm text-muted-foreground">
              Aún no hay integrantes.{puedeGestionar && <> Pulsa <strong>+</strong> para añadir.</>}
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {integrantes.map(m => (
                <li key={m.id} className="flex items-center gap-1 pr-2">
                  <button type="button" disabled={!puedeGestionar} onClick={() => onPerfil(m)}
                    className="flex min-h-12 min-w-0 flex-1 items-center gap-3 px-4 py-2 text-left enabled:hover:bg-muted/50 disabled:cursor-default">
                    <AvatarIntegrante nombre={m.nombre} url={avatarDe(m.id)} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-foreground">{m.nombre}</p>
                      {m.cargo && <p className="mt-0.5 text-xs font-medium text-marca">{etiquetaCargo(m.cargo)}</p>}
                    </div>
                  </button>
                  {puedeGestionar && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="icon" variant="ghost" className="h-9 w-9 shrink-0 rounded-full text-muted-foreground"
                          aria-label={`Acciones de ${m.nombre}`}>
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => onPerfil(m)}>
                          <UserRound className="h-4 w-4" /> Ver perfil
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => onMover(m)}>
                          <ArrowRightLeft className="h-4 w-4" /> Cambiar categoría
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onSelect={() => onEliminar(m)} className="text-destructive focus:text-destructive">
                          <Trash2 className="h-4 w-4" /> Eliminar
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
