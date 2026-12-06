import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDarkMode } from "../theme";

interface ThemeToggleProps {
  /** "cabecera": sobre el color primario; "lateral": sobre la tarjeta de la barra lateral. */
  variante?: "cabecera" | "lateral";
}

export function ThemeToggle({ variante = "cabecera" }: ThemeToggleProps) {
  const [oscuro, alternar] = useDarkMode();
  return (
    <button
      type="button"
      onClick={alternar}
      className={cn(
        "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors",
        variante === "cabecera"
          ? "text-primary-foreground/80 hover:bg-primary-foreground/15 hover:text-primary-foreground"
          : "text-muted-foreground hover:bg-primary/5 hover:text-brand",
      )}
      title={oscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
      aria-label={oscuro ? "Activar modo claro" : "Activar modo oscuro"}
      data-tour="theme-toggle"
    >
      {oscuro ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  );
}
