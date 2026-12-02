import { conBackend } from "@/components/shared/EnConstruccion";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Check, ChevronLeft, ChevronRight, CalendarCheck } from "lucide-react";
import { api } from "@/api/client";
import { useToast } from "@/components/ui/use-toast";
import { MESES, claveMes, conceptoMes, cargarCuotaMensual, formatoEuros } from "@/lib/cuotas";

/**
 * Cuadrícula de 12 meses en la que cada integrante marca los meses de cuota
 * que ha pagado. Marcar crea una Cuota pagada con "mes" (el backend pone la
 * cuota mensual configurada); desmarcar la borra, pero solo si la marcó él.
 * Los meses que apuntó tesorería se ven pagados pero no se pueden quitar aquí.
 */
function MisMesesCuota({ integranteId, integranteNombre, onChange }) {
  const { toast } = useToast();
  const [anio, setAnio] = useState(new Date().getFullYear());
  const [cuotas, setCuotas] = useState([]);
  const [importe, setImporte] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(null); // mes que se está guardando

  const cargar = useCallback(async () => {
    const [mias, cuota] = await Promise.all([
      api.entities.Cuota.filter({ integrante_id: integranteId }),
      cargarCuotaMensual(),
    ]);
    setCuotas(mias);
    setImporte(cuota);
    setCargando(false);
  }, [integranteId]);

  useEffect(() => { if (integranteId) cargar().catch(() => setCargando(false)); }, [integranteId, cargar]);

  const porMes = useMemo(() => {
    const m = {};
    cuotas.filter(c => c.mes).forEach(c => { m[c.mes] = c; });
    return m;
  }, [cuotas]);

  const pagadasAnio = cuotas.filter(c => c.mes?.startsWith(`${anio}-`) && c.pagada);
  const totalAnio = pagadasAnio.reduce((s, c) => s + (parseFloat(c.importe) || 0), 0);

  const toggle = async (mes) => {
    const cuota = porMes[mes];
    if (cuota && cuota.created_by_id !== integranteId) {
      toast({ title: "Este mes lo apuntó tesorería", description: "Habla con el tesorero si hay que cambiarlo." });
      return;
    }
    if (cuota && !confirm(`¿Quitar ${conceptoMes(mes)}?`)) return;
    setOcupado(mes);
    try {
      if (cuota) {
        await api.entities.Cuota.delete(cuota.id);
        setCuotas(prev => prev.filter(c => c.id !== cuota.id));
      } else {
        const nueva = await api.entities.Cuota.create({
          integrante_id: integranteId,
          integrante_nombre: integranteNombre,
          concepto: conceptoMes(mes),
          importe,
          pagada: true,
          mes,
        });
        setCuotas(prev => [...prev, nueva]);
      }
      onChange?.();
    } catch (e) {
      toast({ title: "No se ha podido guardar", description: e.message, variant: "destructive" });
    }
    setOcupado(null);
  };

  if (!integranteId) return null;

  return (
    <motion.div
      variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.38 } } }}
      className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 mb-6"
    >
      <div className="flex items-center justify-between mb-1">
        <p className="text-[#630027] text-sm font-bold flex items-center gap-2">
          <CalendarCheck className="w-4 h-4" /> Mis cuotas mensuales
        </p>
        <div className="flex items-center gap-1">
          <button onClick={() => setAnio(a => a - 1)} className="p-1 rounded-lg text-gray-400 hover:bg-gray-100" aria-label="Año anterior">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-bold text-gray-700 w-12 text-center">{anio}</span>
          <button onClick={() => setAnio(a => a + 1)} className="p-1 rounded-lg text-gray-400 hover:bg-gray-100" aria-label="Año siguiente">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
      <p className="text-xs text-gray-400 mb-4">
        Marca los meses que ya has pagado{importe !== null ? ` (${formatoEuros(importe)} al mes)` : ""}.
      </p>

      {cargando ? (
        <div className="flex justify-center py-6">
          <div className="w-6 h-6 border-2 border-[#630027]/20 border-t-[#630027] rounded-full animate-spin" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {MESES.map((nombre, i) => {
              const mes = claveMes(anio, i);
              const cuota = porMes[mes];
              const pagada = !!cuota?.pagada;
              const pendiente = cuota && !cuota.pagada;
              return (
                <button key={mes} onClick={() => toggle(mes)} disabled={ocupado !== null}
                  aria-pressed={pagada}
                  className={`relative rounded-xl border-2 px-2 py-2.5 text-xs font-semibold transition-all disabled:opacity-60 ${
                    pagada ? "bg-green-50 border-green-400 text-green-700"
                    : pendiente ? "bg-red-50 border-red-200 text-red-600"
                    : "bg-white border-gray-100 text-gray-500 hover:border-[#630027]/30"}`}>
                  {pagada && <Check className="w-3.5 h-3.5 absolute top-1 right-1" />}
                  {ocupado === mes ? "…" : nombre.slice(0, 3)}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
            <span className="text-xs text-gray-400">
              Pagado en {anio}: {pagadasAnio.length} {pagadasAnio.length === 1 ? "mes" : "meses"}
            </span>
            <span className="text-sm font-black text-green-600">{formatoEuros(totalAnio)}</span>
          </div>
        </>
      )}
    </motion.div>
  );
}

export default conBackend(MisMesesCuota, ["Cuota"], { compacto: true, titulo: "Cuotas mensuales" });
