import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { registrarLog } from "@/lib/registrarLog";
import { cargarCuotaMensual, guardarCuotaMensual, parseImporte, formatoEuros } from "@/lib/cuotas";

/** Admin → Ajustes → General: valores de la peña que usa toda la app. */
export default function AjustesGenerales() {
  const [cuota, setCuota] = useState("");
  const [guardada, setGuardada] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    cargarCuotaMensual().then(v => { setGuardada(v); setCuota(String(v).replace(".", ",")); }).catch(() => {});
  }, []);

  const valor = parseImporte(cuota);
  const valido = valor !== null && valor >= 0;
  const cambiado = valido && valor !== guardada;

  const handleGuardar = async () => {
    if (!valido) return;
    setGuardando(true);
    setError("");
    try {
      await guardarCuotaMensual(valor);
      setGuardada(valor);
      await registrarLog({ accion: "editar", entidad: "AppConfig", descripcion: `Cuota mensual: ${formatoEuros(valor)}` });
    } catch (e) {
      setError(e.message || "No se ha podido guardar");
    }
    setGuardando(false);
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1 block">Cuota mensual</label>
        <p className="text-xs text-gray-400 mb-2">
          Lo que paga cada socio al mes. Cada integrante marca en su perfil los meses que ha pagado y se le suma este importe.
        </p>
        <div className="flex items-center gap-2">
          <div className="relative w-32">
            <input inputMode="decimal" value={cuota} onChange={e => setCuota(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") handleGuardar(); }}
              className={`w-full border rounded-xl pl-3 pr-7 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#630027]/20 ${valido || !cuota ? "border-gray-200" : "border-red-300"}`} />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-400">€</span>
          </div>
          <Button onClick={handleGuardar} disabled={!cambiado || guardando}
            className="bg-[#630027] hover:bg-[#4a001d] text-white rounded-xl text-sm">
            {guardando ? "Guardando…" : "Guardar"}
          </Button>
        </div>
        {!valido && cuota && <p className="text-xs text-red-500 mt-1">Escribe un importe válido (p. ej. 10 o 12,50)</p>}
        {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
      </div>
    </div>
  );
}
