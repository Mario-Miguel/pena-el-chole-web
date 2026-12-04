import { useState } from "react";
import { History, Plus, Ticket, Users, Wrench, type LucideIcon } from "lucide-react";
import { conBackend } from "@/components/shared/EnConstruccion";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Cargando, DialogoConfirmar, ErrorCarga, Pagina } from "@/shared/ui";
import { usePermisos } from "@/shared/lib/permisos";
import { cn } from "@/lib/utils";
import { Integrantes } from "@/features/integrantes/api";
import { ENTIDADES_LOTERIA, Loterias, Talonarios, useBorrarLoteria } from "./api";
import { talonariosDe } from "./logica";
import type { Loteria as TipoLoteria } from "./tipos";
import { FormularioLoteria } from "./components/FormularioLoteria";
import { MenuExportar } from "./components/MenuExportar";
import { PestanaGestion } from "./components/gestion/PestanaGestion";
import { HerramientasGestion } from "./components/herramientas/HerramientasGestion";
import { HistorialEntregas } from "./components/historial/HistorialEntregas";
import { MisTalonarios } from "./components/mis/MisTalonarios";
import { avisarError } from "@/shared/lib/avisos";

type Pestana = "mis" | "gestion" | "herramientas" | "historial";
const PESTANAS: Array<{ id: Pestana; etiqueta: string; icono: LucideIcon; gestion?: true }> = [
  { id: "mis", etiqueta: "Mis talonarios", icono: Ticket },
  { id: "gestion", etiqueta: "Gestión", icono: Users, gestion: true },
  { id: "herramientas", etiqueta: "Herramientas", icono: Wrench, gestion: true },
  { id: "historial", etiqueta: "Historial", icono: History, gestion: true },
];

/** Formulario abierto: null cerrado, "nueva" o la lotería que se edita. */
type Formulario = null | "nueva" | TipoLoteria;

function LoteriaPage() {
  const { esJunta: puedeEditar, integranteId } = usePermisos();
  const [pestana, setPestana] = useState<Pestana>("mis");
  const [formulario, setFormulario] = useState<Formulario>(null);
  const [aEliminar, setAEliminar] = useState<TipoLoteria | null>(null);

  const loterias = Loterias.useLista({ sort: "-created_date" });
  const talonarios = Talonarios.useLista();
  const integrantes = Integrantes.useLista({ enabled: puedeEditar });
  const borrarLoteria = useBorrarLoteria();

  const listaLoterias = loterias.data ?? [];
  const listaTalonarios = talonarios.data ?? [];
  const pestanas = PESTANAS.filter(p => !p.gestion || puedeEditar);

  const eliminar = async () => {
    if (!aEliminar) return;
    try {
      await borrarLoteria.mutateAsync({ loteria: aEliminar, talonarios: talonariosDe(listaTalonarios, aEliminar.id) });
      setAEliminar(null);
    } catch (err) {
      avisarError(err, "No se pudo eliminar la campaña");
    }
  };

  const contenido = () => {
    if (loterias.isLoading || talonarios.isLoading) return <Cargando />;
    if (loterias.isError || talonarios.isError) {
      return <ErrorCarga error={loterias.error ?? talonarios.error} onReintentar={() => { void loterias.refetch(); void talonarios.refetch(); }} />;
    }
    return (
      <Tabs value={pestana} onValueChange={v => setPestana(v as Pestana)} className="space-y-4">
        <TabsList className={cn("grid h-auto w-full", pestanas.length === 4 ? "grid-cols-4" : "grid-cols-1")}>
          {pestanas.map(p => (
            <TabsTrigger key={p.id} value={p.id} className="flex min-h-10 flex-col gap-0.5 px-1 text-[11px] sm:flex-row sm:gap-1.5 sm:text-sm">
              <p.icono className="h-4 w-4" /> <span className="truncate">{p.etiqueta}</span>
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="mis">
          <MisTalonarios talonarios={listaTalonarios} loterias={listaLoterias} integranteId={integranteId} />
        </TabsContent>
        {puedeEditar && (
          <>
            <TabsContent value="gestion">
              <PestanaGestion loterias={listaLoterias} talonarios={listaTalonarios} integrantes={integrantes.data ?? []}
                puedeEditar={puedeEditar} onCrear={() => setFormulario("nueva")} onEditar={setFormulario} onEliminar={setAEliminar} />
            </TabsContent>
            <TabsContent value="herramientas">
              <HerramientasGestion loterias={listaLoterias} talonarios={listaTalonarios} />
            </TabsContent>
            <TabsContent value="historial">
              <HistorialEntregas loterias={listaLoterias} />
            </TabsContent>
          </>
        )}
      </Tabs>
    );
  };

  return (
    <Pagina titulo="Lotería" descripcion="Gestión de talonarios y recaudación" icono={Ticket} ayuda="loteria" ancho="md"
      acciones={puedeEditar && <>
        <MenuExportar loterias={listaLoterias} talonarios={listaTalonarios} />
        <Button onClick={() => setFormulario("nueva")}><Plus /> Nueva</Button>
      </>}>
      {contenido()}

      {formulario && (
        <FormularioLoteria key={formulario === "nueva" ? "nueva" : formulario.id} abierto
          onCambiar={abierto => { if (!abierto) setFormulario(null); }}
          loteria={formulario === "nueva" ? null : formulario} />
      )}
      <DialogoConfirmar
        abierto={!!aEliminar}
        mensaje={`¿Eliminar la campaña "${aEliminar?.nombre}"? Se eliminarán también todos sus talonarios.`}
        textoConfirmar="Eliminar campaña"
        onConfirmar={eliminar}
        onCancelar={() => setAEliminar(null)}
      />
    </Pagina>
  );
}

export default conBackend(LoteriaPage, ENTIDADES_LOTERIA);
