import { cn } from "@/lib/utils";
import { initial, initials } from "@/shared/lib/names";

const TAMANOS = {
  sm: "h-9 w-9 text-sm",
  md: "h-10 w-10 text-sm",
  lg: "h-20 w-20 text-2xl font-black",
} as const;

interface MemberAvatarProps {
  name: string;
  /** Foto de la cuenta (`SesionUsuario.avatar_url`). */
  url?: string | null;
  size?: keyof typeof TAMANOS;
  className?: string;
}

/** Foto del integrante o, si no tiene, su inicial (iniciales en grande). */
export function MemberAvatar({ name, url, size = "sm", className }: MemberAvatarProps) {
  return (
    <div className={cn(
      "flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 font-bold text-brand",
      TAMANOS[size],
      className,
    )}>
      {url
        ? <img src={url} alt="" loading="lazy" className="h-full w-full object-cover" />
        : size === "lg" ? initials(name) : initial(name)}
    </div>
  );
}
