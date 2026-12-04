import { useState } from "react";
import { BarChart3, BookOpen, FileDown, ListFilter, Plus, RefreshCw, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Cargando, ErrorCarga, Pagina } from "@/shared/ui";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/auth/AuthContext";
import { useContabilidad } from "./useContabilidad";
import { BalanceUsuarios } from "./components/contabilidad/BalanceUsuarios";
import { MovimientosConsolidados } from "./components/contabilidad/MovimientosConsolidados";
import { NuevoMovimientoDialog } from "./components/contabilidad/NuevoMovimientoDialog";
import { ResumenGeneral } from "./components/contabilidad/ResumenGeneral";
import { DialogoExportarExcel } from "./components/contabilidad/DialogoExportarExcel";
import { BotonSincronizarGoogle } from "./components/contabilidad/BotonSincronizarGoogle";

const PESTANAS = [
  { id: "resumen", etiqueta: "Resumen", icono: BarChart3 },
  { id: "movimientos", etiqueta: "Movimientos", icono: ListFilter },
  { id: "usuarios", etiqueta: "Usuarios", icono: Users },
] as const;

/** Contabilidad: consolidado de todo el dinero de la peña. */
export default function ContabilidadPage() {
  const { sesion } = useAuth();
  // Cualquiera con cargo (o admin) puede añadir movimientos; nunca solo lectura
  const puedeEditar = !!sesion && !sesion.soloLectura && (sesion.esAdmin || !!sesion.cargo);
  // Mismos permisos que el endpoint (admin o cualquier cargo)
  const puedeSincronizar = !!sesion && (sesion.esAdmin || !!sesion.cargo);
  const c = useContabilidad();
  const [pestana, setPestana] = useState<string>("resumen");
  const [nuevo, setNuevo] = useState(false);
  const [exportar, setExportar] = useState(false);

  return (
    <Pagina titulo="Contabilidad" descripcion="Consolidado de toda la peña" icono={BookOpen} ancho="lg"
      acciones={<>
        <Button variant="outline" onClick={c.recargar} aria-label="Actualizar">
          <RefreshCw className={cn(c.actualizando && "animate-spin")} /> Actualizar
        </Button>
        <Button variant="outline" onClick={() => setExportar(true)}><FileDown /> Excel</Button>
        {puedeSincronizar && <BotonSincronizarGoogle />}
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

        {c.cargando ? <Cargando /> : c.hayError ? <ErrorCarga error={c.error} onReintentar={c.recargar} /> : (
          <>
            <TabsContent value="resumen" className="mt-4">
              <ResumenGeneral movimientos={c.movimientos} pendienteProveedores={c.pendienteProveedores} presupuestos={c.presupuestos} />
            </TabsContent>
            <TabsContent value="movimientos" className="mt-4"><MovimientosConsolidados movimientos={c.movimientos} /></TabsContent>
            <TabsContent value="usuarios" className="mt-4"><BalanceUsuarios balances={c.balances} /></TabsContent>
          </>
        )}
      </Tabs>

      {puedeEditar && <NuevoMovimientoDialog abierto={nuevo} onCambiar={setNuevo} />}
      <DialogoExportarExcel abierto={exportar} onCambiar={setExportar} />
    </Pagina>
  );
}
