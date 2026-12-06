import { useState } from "react";
import { BookOpen, Euro, PiggyBank, Wallet } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Page } from "@/shared/ui";
import CashbookContent from "./components/cashbook/CashbookContent";
import FeesContent from "./components/fees/FeesContent";
import BudgetContent from "./components/budget/BudgetContent";

const PESTANAS = [
  { id: "caja", etiqueta: "Libro de Caja", icono: BookOpen },
  { id: "cuotas", etiqueta: "Cuotas", icono: Euro },
  { id: "presupuesto", etiqueta: "Presupuesto", icono: PiggyBank },
] as const;

/** Finanzas: libro de caja, cuotas y presupuesto en pestañas. */
export default function FinancePage() {
  const [pestana, setPestana] = useState<string>("caja");

  return (
    <Page title="Finanzas" description="Caja · Cuotas · Presupuesto" icon={Wallet} width="md">
      <Tabs value={pestana} onValueChange={setPestana}>
        <TabsList className="grid h-auto w-full grid-cols-3">
          {PESTANAS.map(({ id, etiqueta, icono: Icono }) => (
            <TabsTrigger key={id} value={id} className="min-h-8 gap-1.5 text-xs font-semibold">
              <Icono className="h-4 w-4" />
              <span className="truncate">{etiqueta}</span>
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="caja" className="mt-4"><CashbookContent /></TabsContent>
        <TabsContent value="cuotas" className="mt-4"><FeesContent /></TabsContent>
        <TabsContent value="presupuesto" className="mt-4"><BudgetContent /></TabsContent>
      </Tabs>
    </Page>
  );
}
