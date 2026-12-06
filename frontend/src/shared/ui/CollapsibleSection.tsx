import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface CollapsibleSectionProps {
  title: ReactNode;
  icon?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}

/** Tarjeta (como `Section`) con cabecera que pliega y despliega su contenido. */
export function CollapsibleSection({ title, icon, defaultOpen = false, children }: CollapsibleSectionProps) {
  const [abierta, setAbierta] = useState(defaultOpen);
  return (
    <section className="card overflow-hidden">
      <button type="button" onClick={() => setAbierta(v => !v)} aria-expanded={abierta}
        className="flex min-h-12 w-full items-center gap-2 px-4 py-3 text-left transition-colors hover:bg-muted/50">
        {icon}
        <span className="section-title flex min-w-0 flex-1 items-center gap-2">{title}</span>
        <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", abierta && "rotate-180")} />
      </button>
      {abierta && <div className="border-t border-border">{children}</div>}
    </section>
  );
}
