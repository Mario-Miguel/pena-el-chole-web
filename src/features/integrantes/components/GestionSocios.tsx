import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import EnConstruccion from "@/components/shared/EnConstruccion";
import { Cargando, ErrorCarga, Estadistica, EstadoVacio } from "@/shared/ui";
import { Cuotas } from "@/features/finanzas/api";
import { Integrantes } from "../api";
import type { Cuota } from "@/features/finanzas/tipos";
import { CATEGORIAS, coincideNombre, cuotasPorIntegrante, hoyISO, porNombre, resumenCuotas } from "../logica";
import { DialogoNuevoSocio } from "./DialogoNuevoSocio";
import { TarjetaSocio } from "./TarjetaSocio";
import { avisarFallo } from "@/shared/lib/avisos";

const TODAS = "todas";

/** Miembros y sus cuotas (panel de cargos y administración). */
export function GestionSocios() {
  return (
    <EnConstruccion entidades={["Cuota"]} titulo={undefined} compacto={false}>
      <ContenidoGestionSocios />
    </EnConstruccion>
  );
}

function ContenidoGestionSocios() {
  const integrantesQ = Integrantes.useLista();
  const cuotasQ = Cuotas.useLista();
  const actualizarCuota = Cuotas.useActualizar();

  const [busqueda, setBusqueda] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState(TODAS);
  const [nuevoAbierto, setNuevoAbierto] = useState(false);
  const [abiertos, setAbiertos] = useState<Record<string, boolean>>({});

  const integrantes = useMemo(() => [...(integrantesQ.data ?? [])].sort(porNombre), [integrantesQ.data]);
  const cuotas = useMemo(() => cuotasQ.data ?? [], [cuotasQ.data]);
  const cuotasDe = useMemo(() => cuotasPorIntegrante(cuotas), [cuotas]);
  const resumen = resumenCuotas(integrantes.length, cuotas);
  const filtrados = integrantes.filter(i =>
    coincideNombre(i, busqueda) && (filtroCategoria === TODAS || i.categoria === filtroCategoria));

  const cambiarPago = async (cuota: Cuota) => {
    try {
      await actualizarCuota.mutateAsync({
        id: cuota.id,
        cambios: { pagada: !cuota.pagada, fecha_pago: !cuota.pagada ? hoyISO() : "" },
      });
    } catch (e) {
      avisarFallo(e, "No se pudo actualizar la cuota");
    }
  };

  if (integrantesQ.isLoading || cuotasQ.isLoading) return <Cargando />;
  if (integrantesQ.isError || cuotasQ.isError) {
    return <ErrorCarga error={integrantesQ.error ?? cuotasQ.error}
      onReintentar={() => { void integrantesQ.refetch(); void cuotasQ.refetch(); }} />;
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2 md:gap-3">
        <Estadistica etiqueta="Miembros" valor={resumen.total} />
        <Estadistica etiqueta="Cuotas al día" valor={resumen.alDia} tono="exito" />
        <Estadistica etiqueta="Pendientes" valor={resumen.pendientes} tono="peligro" />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[10rem] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Buscar socio…"
            className="pl-9" aria-label="Buscar socio" />
        </div>
        <Select value={filtroCategoria} onValueChange={setFiltroCategoria}>
          <SelectTrigger className="w-auto min-w-[8rem] flex-1 sm:flex-none" aria-label="Filtrar por categoría">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TODAS}>Todas</SelectItem>
            {CATEGORIAS.map(c => <SelectItem key={c.clave} value={c.clave}>{c.etiqueta}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button onClick={() => setNuevoAbierto(true)} className="flex-1 sm:flex-none">
          <Plus className="h-4 w-4" /> Añadir
        </Button>
      </div>

      <div className="space-y-2">
        {filtrados.length === 0 && <EstadoVacio titulo="Sin resultados" />}
        {filtrados.map(i => (
          <TarjetaSocio key={i.id} integrante={i} cuotas={cuotasDe.get(i.id) ?? []}
            abierta={!!abiertos[i.id]}
            onAlternar={() => setAbiertos(a => ({ ...a, [i.id]: !a[i.id] }))}
            onCambiarPago={c => void cambiarPago(c)} />
        ))}
      </div>

      <DialogoNuevoSocio abierto={nuevoAbierto} onCerrar={() => setNuevoAbierto(false)} />
    </div>
  );
}
