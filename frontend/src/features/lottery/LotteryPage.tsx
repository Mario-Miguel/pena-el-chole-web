import { useState } from "react";
import { History, Plus, Ticket, Users, Wrench, type LucideIcon } from "lucide-react";
import { withBackend } from "@/components/shared/UnderConstruction";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loading, ConfirmDialog, LoadError, Page } from "@/shared/ui";
import { usePermissions } from "@/shared/lib/permissions";
import { cn } from "@/lib/utils";
import { Members } from "@/features/members/api";
import { LOTTERY_ENTITIES, Lotteries, TicketBooks, useDeleteLottery } from "./api";
import { ticketBooksOf } from "./logic";
import type { Lottery as TipoLoteria } from "./types";
import { LotteryForm } from "./components/LotteryForm";
import { ExportMenu } from "./components/ExportMenu";
import { ManagementTab } from "./components/management/ManagementTab";
import { ManagementTools } from "./components/tools/ManagementTools";
import { DeliveryHistory } from "./components/history/DeliveryHistory";
import { MyTicketBooks } from "./components/mine/MyTicketBooks";
import { notifyError } from "@/shared/lib/toasts";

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
  const { esJunta: puedeEditar, integranteId } = usePermissions();
  const [pestana, setPestana] = useState<Pestana>("mis");
  const [formulario, setFormulario] = useState<Formulario>(null);
  const [aEliminar, setAEliminar] = useState<TipoLoteria | null>(null);

  const loterias = Lotteries.useList({ sort: "-created_date" });
  const talonarios = TicketBooks.useList();
  const integrantes = Members.useList({ enabled: puedeEditar });
  const borrarLoteria = useDeleteLottery();

  const listaLoterias = loterias.data ?? [];
  const listaTalonarios = talonarios.data ?? [];
  const pestanas = PESTANAS.filter(p => !p.gestion || puedeEditar);

  const eliminar = async () => {
    if (!aEliminar) return;
    try {
      await borrarLoteria.mutateAsync({ loteria: aEliminar, talonarios: ticketBooksOf(listaTalonarios, aEliminar.id) });
      setAEliminar(null);
    } catch (err) {
      notifyError(err, "No se pudo eliminar la campaña");
    }
  };

  const contenido = () => {
    if (loterias.isLoading || talonarios.isLoading) return <Loading />;
    if (loterias.isError || talonarios.isError) {
      return <LoadError error={loterias.error ?? talonarios.error} onRetry={() => { void loterias.refetch(); void talonarios.refetch(); }} />;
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
          <MyTicketBooks talonarios={listaTalonarios} loterias={listaLoterias} integranteId={integranteId} />
        </TabsContent>
        {puedeEditar && (
          <>
            <TabsContent value="gestion">
              <ManagementTab loterias={listaLoterias} talonarios={listaTalonarios} integrantes={integrantes.data ?? []}
                puedeEditar={puedeEditar} onCrear={() => setFormulario("nueva")} onEditar={setFormulario} onEliminar={setAEliminar} />
            </TabsContent>
            <TabsContent value="herramientas">
              <ManagementTools loterias={listaLoterias} talonarios={listaTalonarios} />
            </TabsContent>
            <TabsContent value="historial">
              <DeliveryHistory loterias={listaLoterias} />
            </TabsContent>
          </>
        )}
      </Tabs>
    );
  };

  return (
    <Page title="Lotería" description="Gestión de talonarios y recaudación" icon={Ticket} help="loteria" width="md"
      actions={puedeEditar && <>
        <ExportMenu loterias={listaLoterias} talonarios={listaTalonarios} />
        <Button onClick={() => setFormulario("nueva")}><Plus /> Nueva</Button>
      </>}>
      {contenido()}

      {formulario && (
        <LotteryForm key={formulario === "nueva" ? "nueva" : formulario.id} abierto
          onCambiar={abierto => { if (!abierto) setFormulario(null); }}
          loteria={formulario === "nueva" ? null : formulario} />
      )}
      <ConfirmDialog
        open={!!aEliminar}
        message={`¿Eliminar la campaña "${aEliminar?.nombre}"? Se eliminarán también todos sus talonarios.`}
        confirmText="Eliminar campaña"
        onConfirm={eliminar}
        onCancel={() => setAEliminar(null)}
      />
    </Page>
  );
}

export default withBackend(LoteriaPage, LOTTERY_ENTITIES);
