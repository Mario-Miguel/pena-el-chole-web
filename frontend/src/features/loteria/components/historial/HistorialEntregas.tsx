import { useState } from "react";
import { History } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Cargando, ErrorCarga, EstadoVacio, Insignia, Seccion } from "@/shared/ui";
import { fecha } from "@/shared/lib/formato";
import { Entregas } from "../../api";
import type { Loteria } from "../../tipos";

/** Registro de talonarios entregados (EntregaTalonario), los 200 más recientes. */
export function HistorialEntregas({ loterias }: { loterias: readonly Loteria[] }) {
  const [filtro, setFiltro] = useState("todas");
  const { data: entregas = [], isLoading, isError, error, refetch } = Entregas.useLista({ sort: "-fecha_entrega", limit: 200 });
  const filtradas = filtro === "todas" ? entregas : entregas.filter(e => e.loteria_id === filtro);

  return (
    <Seccion sinRelleno
      titulo={<span className="flex items-center gap-2"><History className="h-4 w-4 text-marca" /> Historial de entregas</span>}
      acciones={
        <Select value={filtro} onValueChange={setFiltro}>
          <SelectTrigger className="h-8 w-auto max-w-56 text-xs" aria-label="Filtrar por campaña"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas las campañas</SelectItem>
            {loterias.map(l => <SelectItem key={l.id} value={l.id}>{l.nombre}</SelectItem>)}
          </SelectContent>
        </Select>
      }>
      {isLoading ? <Cargando /> : isError ? <ErrorCarga error={error} onReintentar={() => refetch()} />
        : filtradas.length === 0 ? <EstadoVacio icono={History} titulo="No hay entregas registradas" />
          : (
            <div className="divide-y divide-border">
              {filtradas.map(e => (
                <div key={e.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{e.integrante_nombre}</p>
                    <p className="text-xs text-muted-foreground">
                      {e.loteria_nombre} · Nº {e.numeros_inicio}–{e.numeros_fin} · {e.cantidad_vendida}/{e.cantidad_asignada} vendidas
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <Insignia tono="exito">✓ Entregado</Insignia>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{fecha(e.fecha_entrega, "d MMM yyyy · HH:mm")}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
    </Seccion>
  );
}
