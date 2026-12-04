import type { LucideIcon } from "lucide-react";
import { Beer, Cake, Key, Mail, Phone, ShieldCheck, ShieldOff, Users } from "lucide-react";
import { AvatarIntegrante, DialogoAdaptable } from "@/shared/ui";
import { cn } from "@/lib/utils";
import type { Integrante, SesionUsuario } from "../tipos";
import { etiquetaCargo, fechaCumpleLarga, infoCategoria } from "../logica";

interface PerfilIntegranteProps {
  /** Integrante a mostrar; `null` = cerrado. */
  integrante: Integrante | null;
  /** Su cuenta de acceso, si tiene. */
  cuenta?: SesionUsuario | null;
  onCerrar: () => void;
}

/** Ficha de solo lectura de un integrante y de su acceso. */
export function PerfilIntegrante({ integrante, cuenta, onCerrar }: PerfilIntegranteProps) {
  return (
    <DialogoAdaptable
      abierto={!!integrante}
      onCambiar={abierto => { if (!abierto) onCerrar(); }}
      titulo={<span className="sr-only">Perfil de {integrante?.nombre}</span>}
      ancho="sm"
    >
      {integrante && (
        <div className="space-y-4 pb-2">
          <div className="flex flex-col items-center rounded-2xl bg-primary px-5 py-6 text-primary-foreground">
            <AvatarIntegrante nombre={integrante.nombre} url={cuenta?.avatar_url} tamano="lg"
              className="mb-3 border-4 border-primary-foreground/30 bg-primary-foreground/20 text-primary-foreground" />
            <h2 className="text-center text-xl font-black">{integrante.nombre}</h2>
            {integrante.cargo && <p className="mt-0.5 text-sm opacity-80">⚜️ {etiquetaCargo(integrante.cargo)}</p>}
          </div>

          <div className="space-y-3">
            <FilaDato icono={Users} etiqueta="Categoría"
              valor={infoCategoria(integrante.categoria)?.singular ?? integrante.categoria ?? ""} />
            {integrante.cervezas !== undefined && (
              <FilaDato icono={Beer} etiqueta="Cervezas consumidas" valor={`${integrante.cervezas || 0}`} />
            )}
            {integrante.fecha_nacimiento && (
              <FilaDato icono={Cake} etiqueta="Cumpleaños" valor={fechaCumpleLarga(integrante.fecha_nacimiento)} />
            )}
            {integrante.telefono && <FilaDato icono={Phone} etiqueta="Teléfono" valor={integrante.telefono} />}
            {integrante.email && <FilaDato icono={Mail} etiqueta="Email" valor={integrante.email} />}
          </div>

          <div className="space-y-3 border-t border-border pt-3">
            {cuenta ? (<>
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <Key className="h-3.5 w-3.5" /> Acceso
              </p>
              <FilaDato icono={cuenta.disabled ? ShieldOff : ShieldCheck} etiqueta="Usuario"
                valor={`@${cuenta.usuario || integrante.nombre}`} />
              <FilaDato icono={cuenta.disabled ? ShieldOff : ShieldCheck} etiqueta="Estado"
                valor={cuenta.disabled ? "Desactivado" : "Activo"}
                claseValor={cuenta.disabled ? "text-destructive" : "text-exito"} />
            </>) : (
              <p className="text-xs italic text-muted-foreground">Sin acceso configurado</p>
            )}
          </div>
        </div>
      )}
    </DialogoAdaptable>
  );
}

interface FilaDatoProps {
  icono: LucideIcon;
  etiqueta: string;
  valor: string;
  claseValor?: string;
}

function FilaDato({ icono: Icono, etiqueta, valor, claseValor }: FilaDatoProps) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted">
        <Icono className="h-4 w-4 text-muted-foreground" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] text-muted-foreground">{etiqueta}</p>
        <p className={cn("truncate text-sm font-semibold text-foreground", claseValor)}>{valor}</p>
      </div>
    </div>
  );
}
