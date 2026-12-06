import { useState } from "react";
import { BarChart3, BookOpen, FileDown, ListFilter, Plus, RefreshCw, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loading, LoadError, Page } from "@/shared/ui";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/auth/AuthContext";
import { useAccounting } from "./useAccounting";
import { UserBalances } from "./components/accounting/UserBalances";
import { ConsolidatedMovements } from "./components/accounting/ConsolidatedMovements";
import { NewMovementDialog } from "./components/accounting/NewMovementDialog";
import { GeneralSummary } from "./components/accounting/GeneralSummary";
import { ExcelExportDialog } from "./components/accounting/ExcelExportDialog";
import { GoogleSyncButton } from "./components/accounting/GoogleSyncButton";

const PESTANAS = [
  { id: "resumen", etiqueta: "Resumen", icono: BarChart3 },
  { id: "movimientos", etiqueta: "Movimientos", icono: ListFilter },
  { id: "usuarios", etiqueta: "Usuarios", icono: Users },
] as const;

/** Contabilidad: consolidado de todo el dinero de la peña. */
export default function AccountingPage() {
  const { sesion } = useAuth();
  // Cualquiera con cargo (o admin) puede añadir movimientos; nunca solo lectura
  const puedeEditar = !!sesion && !sesion.soloLectura && (sesion.esAdmin || !!sesion.cargo);
  // Mismos permisos que el endpoint (admin o cualquier cargo)
  const puedeSincronizar = !!sesion && (sesion.esAdmin || !!sesion.cargo);
  const c = useAccounting();
  const [pestana, setPestana] = useState<string>("resumen");
  const [nuevo, setNuevo] = useState(false);
  const [exportar, setExportar] = useState(false);

  return (
    <Page title="Contabilidad" description="Consolidado de toda la peña" icon={BookOpen} width="lg"
      actions={<>
        <Button variant="outline" onClick={c.recargar} aria-label="Actualizar">
          <RefreshCw className={cn(c.actualizando && "animate-spin")} /> Actualizar
        </Button>
        <Button variant="outline" onClick={() => setExportar(true)}><FileDown /> Excel</Button>
        {puedeSincronizar && <GoogleSyncButton />}
        {puedeEditar && <Button onClick={() => setNuevo(true)}><Plus /> Nuevo</Button>}
      </>}>
      <Tabs value={pestana} onValueChange={setPestana}>
        <TabsList className="grid h-auto w-full grid-cols-3">
          {PESTANAS.map(({ id, etiqueta, icono: Icono }) => (
            <TabsTrigger key={id} value={id} className="min-h-8 gap-1.5 text-xs font-bold">
              <Icono className="h-4 w-4" /> <span className="truncate">{etiqueta}</span>
            </TabsTrigger>
          ))}
        </TabsList>

        {c.cargando ? <Loading /> : c.hayError ? <LoadError error={c.error} onRetry={c.recargar} /> : (
          <>
            <TabsContent value="resumen" className="mt-4">
              <GeneralSummary movimientos={c.movimientos} pendienteProveedores={c.pendienteProveedores} presupuestos={c.presupuestos} />
            </TabsContent>
            <TabsContent value="movimientos" className="mt-4"><ConsolidatedMovements movimientos={c.movimientos} /></TabsContent>
            <TabsContent value="usuarios" className="mt-4"><UserBalances balances={c.balances} /></TabsContent>
          </>
        )}
      </Tabs>

      {puedeEditar && <NewMovementDialog abierto={nuevo} onCambiar={setNuevo} />}
      <ExcelExportDialog abierto={exportar} onCambiar={setExportar} />
    </Page>
  );
}
