import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Stepper } from "@/shared/ui";

interface SoldPickerProps {
  valor: number;
  onCambiar: (valor: number) => void;
  /** Papeletas asignadas: no se puede pasar de ahí. */
  max: number;
}

/** Contador − n + y un campo para sumar (o restar) varias de golpe. */
export function SoldPicker({ valor, onCambiar, max }: SoldPickerProps) {
  const [suma, setSuma] = useState("");
  const aplicar = () => {
    const v = parseInt(suma);
    if (!isNaN(v)) onCambiar(Math.min(max, Math.max(0, valor + v)));
    setSuma("");
  };
  return (
    <div className="space-y-3">
      <div className="flex justify-center rounded-xl bg-muted py-3">
        <Stepper value={valor} onChange={onCambiar} max={max} label="Papeletas vendidas" className="[&>span]:w-14 [&>span]:text-2xl" />
      </div>
      <div className="flex gap-2">
        <Input type="number" value={suma} placeholder="Añadir número exacto... (+N)" aria-label="Sumar vendidas"
          onChange={e => setSuma(e.target.value)} onKeyDown={e => { if (e.key === "Enter") aplicar(); }} className="flex-1" />
        <Button variant="outline" onClick={aplicar} disabled={!suma}>Añadir</Button>
      </div>
    </div>
  );
}
