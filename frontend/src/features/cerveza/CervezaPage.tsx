import { useMemo, useState } from "react";
import { Archive, Beer, Package, Users, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Cargando, DialogoConfirmar, ErrorCarga, Estadistica, Pagina, RejillaEstadisticas, Segmentado } from "@/shared/ui";
import { usePermisos } from "@/shared/lib/permisos";
import { euros } from "@/shared/lib/formato";
import { ConfiguracionesApp } from "@/api/configuracion";
import { Integrantes, SesionesUsuario } from "@/features/integrantes/api";
import {
  ConsumosCerveza, useArchivarAnio, useBorrarConsumos,
  useConsumosAbiertos, useGuardarPrecio, useLotes, usePagosAbiertos, usePrecioCerveza, useQuitarConsumo,
} from "./api";
import {
  PREFIJO_ARCHIVO, calcularCuentas, claveCuenta, consumoAQuitar, consumoPorTipo, leerArchivos,
  pendientesAConsumos, resumenArchivo, tiposDeLotes, ultimoTipoPorCuenta,
} from "./logica";
import type { ArchivoCerveza as Archivo, CuentaCerveza } from "./tipos";
import { usePendientes } from "./usePendientes";
import { ArchivoCerveza } from "./components/ArchivoCerveza";
import { BarraPendientes } from "./components/BarraPendientes";
import { CuentasCerveza } from "./components/CuentasCerveza";
import { DialogoArchivar } from "./components/DialogoArchivar";
import { InventarioCerveza } from "./components/InventarioCerveza";
import { ListaConsumo } from "./components/ListaConsumo";
import { PrecioCerveza } from "./components/PrecioCerveza";
import { RankingCerveza } from "./components/RankingCerveza";
import { SelectorTipo } from "./components/SelectorTipo";
import { avisarFallo } from "@/shared/lib/avisos";

type Pestana = "consumo" | "inventario";
const PESTANAS = [
  { valor: "consumo", etiqueta: <span className="flex items-center justify-center gap-2"><Users className="h-4 w-4" /> Consumo</span> },
  { valor: "inventario", etiqueta: <span className="flex items-center justify-center gap-2"><Package className="h-4 w-4" /> Inventario</span> },
] as const;

type Confirmacion = { tipo: "limpiar"; cuenta: CuentaCerveza } | { tipo: "archivo"; archivo: Archivo };


export default function CervezaPage() {
  const { sesion, esPresidencia } = usePermisos();
  const puedeArchivar = esPresidencia;
  const puedeVerCuentas = esPresidencia || !!sesion?.cargo;

  const integrantes = Integrantes.useLista();
  const sesiones = SesionesUsuario.useLista();
  const consumosQ = useConsumosAbiertos();
  const pagosQ = usePagosAbiertos();
  const precioQ = usePrecioCerveza();
  const lotesQ = useLotes();
  const configs = ConfiguracionesApp.useLista();

  const crearConsumos = ConsumosCerveza.useCrearVarias();
  const quitarConsumo = useQuitarConsumo();
  const borrarConsumos = useBorrarConsumos();
  const guardarPrecio = useGuardarPrecio();
  const archivar = useArchivarAnio();
  const borrarConfig = ConfiguracionesApp.useBorrar();

  const [pestana, setPestana] = useState<Pestana>("consumo");
  const [cuentasAbierto, setCuentasAbierto] = useState(false);
  const [archivarAbierto, setArchivarAbierto] = useState(false);
  const [selector, setSelector] = useState<CuentaCerveza | null>(null);
  const [confirmacion, setConfirmacion] = useState<Confirmacion | null>(null);
  const pend = usePendientes();

  const consumos = useMemo(() => consumosQ.data ?? [], [consumosQ.data]);
  const pagos = useMemo(() => pagosQ.data ?? [], [pagosQ.data]);
  const precio = precioQ.precio;
  const cuentas = useMemo(() => calcularCuentas(integrantes.data ?? [], consumos, pagos), [integrantes.data, consumos, pagos]);
  const porTipo = useMemo(() => consumoPorTipo(consumos), [consumos]);
  const ultimoTipo = useMemo(() => ultimoTipoPorCuenta(consumos), [consumos]);
  const tipos = useMemo(() => tiposDeLotes(lotesQ.data ?? []), [lotesQ.data]);
  const archivos = useMemo(() => leerArchivos(configs.data ?? []), [configs.data]);
  const avatarPorIntegrante = useMemo(
    () => new Map((sesiones.data ?? []).map(s => [s.integrante_id, s.avatar_url || null])), [sesiones.data]);
  const totalCervezas = cuentas.reduce((s, c) => s + c.cervezas, 0);

  // ── Apuntar ──
  const sumar = (c: CuentaCerveza) => (tipos.length > 0 ? setSelector(c) : pend.anadir(c.id, null));
  const restar = (c: CuentaCerveza) => {
    if ((pend.pendientes[c.id]?.length ?? 0) > 0) return pend.quitar(c.id);
    // Con datos viejos, un doble toque quitaría dos veces el mismo consumo.
    if (quitarConsumo.isPending) return;
    const consumo = consumoAQuitar(consumos, c.id, ultimoTipo[c.id] ?? null);
    if (consumo) quitarConsumo.mutate(consumo, { onError: e => avisarFallo(e) });
  };
  const limpiar = (c: CuentaCerveza) => {
    if ((pend.pendientes[c.id]?.length ?? 0) > 0) pend.limpiar(c.id);
    else if (c.cervezas > 0) setConfirmacion({ tipo: "limpiar", cuenta: c });
  };
  const guardarPendientes = async () => {
    const nuevos = pendientesAConsumos(pend.pendientes);
    if (nuevos.length === 0) return;
    try {
      await crearConsumos.mutateAsync(nuevos);
      pend.vaciar();
    } catch (e) { avisarFallo(e); }
  };

  const confirmar = async () => {
    const c = confirmacion;
    setConfirmacion(null);
    if (!c) return;
    try {
      if (c.tipo === "limpiar") {
        await borrarConsumos.mutateAsync(consumos.filter(x => claveCuenta(x.integrante_id) === c.cuenta.id).map(x => x.id));
      } else {
        await borrarConfig.mutateAsync(c.archivo.id);
      }
    } catch (e) { avisarFallo(e); }
  };

  const archivarAnio = async (anio: number) => {
    if (!puedeArchivar) return;
    try {
      await archivar.mutateAsync({
        anio,
        claveArchivo: `${PREFIJO_ARCHIVO}${anio}_${Date.now()}`,
        valorArchivo: JSON.stringify(resumenArchivo(anio, cuentas, pagos, precio)),
        consumos,
        pagos,
      });
      setArchivarAbierto(false);
    } catch (e) { avisarFallo(e); }
  };

  const principales = [integrantes, consumosQ, pagosQ, precioQ];
  const cargando = principales.some(q => q.isLoading);
  const fallo = principales.find(q => q.isError);

  return (
    <Pagina titulo="La despensa de Simón 🍺" descripcion="Control de consumo de la peña" icono={Beer} ayuda="cerveza" ancho="md">
      {cargando ? <Cargando /> : fallo ? (
        <ErrorCarga error={fallo.error} onReintentar={() => principales.forEach(q => void q.refetch())} />
      ) : (<>
        <PrecioCerveza precio={precio}
          onGuardar={puedeArchivar ? v => guardarPrecio.mutate(v, { onError: e => avisarFallo(e) }) : null} />

        <Segmentado completo opciones={PESTANAS} valor={pestana} onCambiar={setPestana}
          className="rounded-xl [&>button]:min-h-10 [&>button]:text-sm" />

        {pestana === "consumo" ? (<>
          <RejillaEstadisticas className="lg:grid-cols-2">
            <Estadistica etiqueta="Cervezas total" valor={totalCervezas} icono={Beer} tono="neutro" />
            <Estadistica etiqueta="Recaudación total" valor={euros(totalCervezas * precio)} icono={Wallet} />
          </RejillaEstadisticas>

          {(puedeVerCuentas || puedeArchivar) && (
            <div className="flex gap-2 [&>*]:flex-1">
              {puedeVerCuentas && <Button variant="outline" onClick={() => setCuentasAbierto(true)}><Wallet /> Cuentas</Button>}
              {puedeArchivar && <Button variant="outline" onClick={() => setArchivarAbierto(true)}><Archive /> Archivar</Button>}
            </div>
          )}

          <ListaConsumo cuentas={cuentas} precio={precio} pendientes={pend.pendientes}
            avatarDe={c => (c.integranteId ? avatarPorIntegrante.get(c.integranteId) ?? null : null)}
            onSumar={sumar} onRestar={restar} onLimpiar={limpiar} />

          <RankingCerveza cuentas={cuentas} />

          <ArchivoCerveza archivos={archivos} puedeBorrar={puedeArchivar}
            onBorrar={archivo => setConfirmacion({ tipo: "archivo", archivo })} />

          <BarraPendientes total={pend.total} precio={precio} guardando={crearConsumos.isPending} onGuardar={guardarPendientes} />
          {pend.total > 0 && <div className="h-20" aria-hidden />}
        </>) : (
          <InventarioCerveza puedeGestionar={puedeArchivar} consumoPorTipo={porTipo} />
        )}
      </>)}

      <SelectorTipo nombre={selector?.nombre ?? null} tipos={tipos} ultimoTipo={selector ? ultimoTipo[selector.id] ?? null : null}
        pendientes={selector ? pend.pendientes[selector.id] ?? [] : []}
        onElegir={tipo => selector && pend.anadir(selector.id, tipo)} onCerrar={() => setSelector(null)} />

      <CuentasCerveza abierto={cuentasAbierto} onCambiar={setCuentasAbierto} cuentas={cuentas} pagos={pagos}
        precio={precio} puedeGestionar={puedeArchivar} />

      <DialogoArchivar abierto={archivarAbierto} onCambiar={setArchivarAbierto} totalCervezas={totalCervezas}
        archivando={archivar.isPending} onArchivar={archivarAnio} />

      <DialogoConfirmar
        abierto={confirmacion !== null}
        mensaje={confirmacion?.tipo === "limpiar"
          ? `¿Borrar las ${confirmacion.cuenta.cervezas} cervezas de ${confirmacion.cuenta.nombre}?`
          : "¿Eliminar este archivo? No se puede deshacer."}
        onConfirmar={confirmar}
        onCancelar={() => setConfirmacion(null)}
      />
    </Pagina>
  );
}
