import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface SeccionPlegableProps {
  titulo: ReactNode;
  icono?: ReactNode;
  inicialAbierta?: boolean;
  children: ReactNode;
}

/** Tarjeta (como `Seccion`) con cabecera que pliega y despliega su contenido. */
export function SeccionPlegable({ titulo, icono, inicialAbierta = false, children }: SeccionPlegableProps) {
  const [abierta, setAbierta] = useState(inicialAbierta);
  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-sm">
      <button type="button" onClick={() => setAbierta(v => !v)} aria-expanded={abierta}
        className="flex min-h-12 w-full items-center gap-2 px-4 py-3 text-left transition-colors hover:bg-muted/50">
        {icono}
        <span className="flex min-w-0 flex-1 items-center gap-2 text-sm font-bold uppercase tracking-wide text-muted-foreground">{titulo}</span>
        <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", abierta && "rotate-180")} />
      </button>
      {abierta && <div className="border-t border-border">{children}</div>}
    </section>
  );
}
