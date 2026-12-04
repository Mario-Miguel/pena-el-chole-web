import { useState } from "react";
import { BookOpen, Euro, PiggyBank, Wallet } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Pagina } from "@/shared/ui";
import LibroCajaContent from "./components/caja/LibroCajaContent";
import CuotasContent from "./components/cuotas/CuotasContent";
import PresupuestoContent from "./components/presupuesto/PresupuestoContent";

const PESTANAS = [
  { id: "caja", etiqueta: "Libro de Caja", icono: BookOpen },
  { id: "cuotas", etiqueta: "Cuotas", icono: Euro },
  { id: "presupuesto", etiqueta: "Presupuesto", icono: PiggyBank },
] as const;

/** Finanzas: libro de caja, cuotas y presupuesto en pestañas. */
export default function FinanzasPage() {
  const [pestana, setPestana] = useState<string>("caja");

  return (
    <Pagina titulo="Finanzas" descripcion="Caja · Cuotas · Presupuesto" icono={Wallet} ancho="md">
      <Tabs value={pestana} onValueChange={setPestana}>
        <TabsList className="grid h-auto w-full grid-cols-3">
          {PESTANAS.map(({ id, etiqueta, icono: Icono }) => (
            <TabsTrigger key={id} value={id} className="min-h-8 gap-1.5 text-xs font-semibold">
              <Icono className="h-4 w-4" />
              <span className="truncate">{etiqueta}</span>
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="caja" className="mt-4"><LibroCajaContent /></TabsContent>
        <TabsContent value="cuotas" className="mt-4"><CuotasContent /></TabsContent>
        <TabsContent value="presupuesto" className="mt-4"><PresupuestoContent /></TabsContent>
      </Tabs>
    </Pagina>
  );
}
