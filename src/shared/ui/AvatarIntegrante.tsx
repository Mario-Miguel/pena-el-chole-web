import { cn } from "@/lib/utils";
import { inicial, iniciales } from "@/shared/lib/nombres";

const TAMANOS = {
  sm: "h-9 w-9 text-sm",
  md: "h-10 w-10 text-sm",
  lg: "h-20 w-20 text-2xl font-black",
} as const;

interface AvatarIntegranteProps {
  nombre: string;
  /** Foto de la cuenta (`SesionUsuario.avatar_url`). */
  url?: string | null;
  tamano?: keyof typeof TAMANOS;
  className?: string;
}

/** Foto del integrante o, si no tiene, su inicial (iniciales en grande). */
export function AvatarIntegrante({ nombre, url, tamano = "sm", className }: AvatarIntegranteProps) {
  return (
    <div className={cn(
      "flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 font-bold text-marca",
      TAMANOS[tamano],
      className,
    )}>
      {url
        ? <img src={url} alt="" loading="lazy" className="h-full w-full object-cover" />
        : tamano === "lg" ? iniciales(nombre) : inicial(nombre)}
    </div>
  );
}
