import React, { useMemo, useState } from "react";
import { TrendingUp, TrendingDown, Wallet, Scale, AlertCircle, PiggyBank } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import {
  fmt, calcIngresos, calcGastos, calcBalance, agruparPorCategoria, etiquetaCategoria, totalesPresupuesto,
} from "@/lib/finanzas";

/**
 * Resumen de Contabilidad: el dinero total de la peña (ingresos − gastos de
 * todas las fuentes), su desglose por categoría, las deudas con proveedores
 * que faltan por pagar y, aparte, la comparación con el Presupuesto del año.
 * El Presupuesto NO se suma al total: sus importes reales son los mismos
 * gastos e ingresos que ya entran por caja, tickets, cuotas…
 */
export default function ResumenGeneral({ movimientos, pendienteProveedores = { total: 0, cantidad: 0 }, presupuestos = [] }) {
  const ingresos = calcIngresos(movimientos);
  const gastos = calcGastos(movimientos);
  const balance = calcBalance(movimientos);
  const trasPagarDeudas = balance - pendienteProveedores.total;

  const porCategoria = agruparPorCategoria(movimientos);

  const kpis = [
    { label: "Ingresos totales", value: fmt(ingresos), icon: TrendingUp, color: "text-emerald-600", bg: "bg-emerald-50" },
    { label: "Gastos totales", value: fmt(gastos), icon: TrendingDown, color: "text-red-600", bg: "bg-red-50" },
    { label: "Balance", value: fmt(balance), icon: Scale, color: balance >= 0 ? "text-emerald-600" : "text-red-600", bg: balance >= 0 ? "bg-emerald-50" : "bg-red-50" },
    { label: "Movimientos", value: movimientos.length, icon: Wallet, color: "text-[#630027]", bg: "bg-[#630027]/5" },
  ];

  return (
    <div className="space-y-4">
      {/* Total de dinero */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Dinero total de la peña</p>
        <p className={`text-3xl font-black mt-1 ${balance >= 0 ? "text-emerald-600" : "text-red-600"}`}>{fmt(balance)}</p>
        <p className="text-xs text-gray-400 mt-1">
          {fmt(ingresos)} de ingresos − {fmt(gastos)} de gastos, sumando caja, cuotas, cerveza, lotería, donaciones,
          tickets, pagos registrados y pagos a proveedores.
        </p>
        {pendienteProveedores.total > 0 && (
          <div className="mt-3 rounded-xl bg-amber-50 border border-amber-100 px-3 py-2 text-xs text-amber-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>
              Faltan por pagar <strong>{fmt(pendienteProveedores.total)}</strong> a proveedores
              ({pendienteProveedores.cantidad} deuda{pendienteProveedores.cantidad !== 1 ? "s" : ""}).
              Después de pagarlas quedarían{" "}
              <strong className={trasPagarDeudas >= 0 ? "text-emerald-700" : "text-red-600"}>{fmt(trasPagarDeudas)}</strong>.
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpis.map((kpi, i) => {
          const Icon = kpi.icon;
          return (
            <div key={i} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
              <div className={`w-10 h-10 rounded-xl ${kpi.bg} flex items-center justify-center mb-2`}>
                <Icon className={`w-5 h-5 ${kpi.color}`} />
              </div>
              <p className="text-xs text-gray-400 font-medium">{kpi.label}</p>
              <p className={`text-lg font-bold ${kpi.color}`}>{kpi.value}</p>
            </div>
          );
        })}
      </div>

      {/* Desglose por categoría */}
      {porCategoria.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <h3 className="text-sm font-bold text-gray-700 px-4 pt-4 pb-2">Desglose por categoría</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-gray-400 border-b border-gray-100">
                  <th className="text-left font-medium px-4 py-2">Categoría</th>
                  <th className="text-right font-medium px-3 py-2">Ingresos</th>
                  <th className="text-right font-medium px-3 py-2">Gastos</th>
                  <th className="text-right font-medium px-4 py-2">Neto</th>
                </tr>
              </thead>
              <tbody>
                {porCategoria.map(c => {
                  const neto = c.ingresos - c.gastos;
                  return (
                    <tr key={c.categoria} className="border-b border-gray-50">
                      <td className="px-4 py-2 text-gray-700">{etiquetaCategoria(c.categoria)}</td>
                      <td className="px-3 py-2 text-right text-emerald-600">{c.ingresos ? fmt(c.ingresos) : "—"}</td>
                      <td className="px-3 py-2 text-right text-red-500">{c.gastos ? fmt(c.gastos) : "—"}</td>
                      <td className={`px-4 py-2 text-right font-semibold ${neto >= 0 ? "text-emerald-600" : "text-red-600"}`}>{fmt(neto)}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-gray-50 font-bold">
                  <td className="px-4 py-2.5 text-gray-800">Total</td>
                  <td className="px-3 py-2.5 text-right text-emerald-600">{fmt(ingresos)}</td>
                  <td className="px-3 py-2.5 text-right text-red-500">{fmt(gastos)}</td>
                  <td className={`px-4 py-2.5 text-right ${balance >= 0 ? "text-emerald-600" : "text-red-600"}`}>{fmt(balance)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      <ComparacionPresupuesto presupuestos={presupuestos} movimientos={movimientos} />

      {porCategoria.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <h3 className="text-sm font-bold text-gray-700 mb-3">Ingresos vs Gastos por categoría</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={porCategoria.map(c => ({ ...c, nombre: etiquetaCategoria(c.categoria) }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="nombre" tick={{ fontSize: 10 }} angle={-30} textAnchor="end" height={60} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip formatter={(v) => fmt(v)} />
              <Bar dataKey="ingresos" fill="#10b981" name="Ingresos" radius={[4, 4, 0, 0]} />
              <Bar dataKey="gastos" fill="#ef4444" name="Gastos" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

/** Presupuesto del año (previsto y real anotado) frente a lo que dice la contabilidad. */
function ComparacionPresupuesto({ presupuestos, movimientos }) {
  const anioActual = new Date().getFullYear();
  const anios = presupuestos.map(p => p.anio);
  const [anio, setAnio] = useState(() => (anios.includes(anioActual) ? anioActual : anios[0]));
  const ppto = presupuestos.find(p => p.anio === anio);

  const balanceContabilidad = useMemo(() => calcBalance(
    movimientos.filter(m => m.fecha && new Date(m.fecha).getFullYear() === anio)
  ), [movimientos, anio]);

  if (presupuestos.length === 0 || !ppto) return null;
  const t = totalesPresupuesto(ppto);

  const filas = [
    { label: "Previsto en el presupuesto", valor: t.balancePrevisto, detalle: `${fmt(t.ingresoPrevisto)} − ${fmt(t.gastoPrevisto)}` },
    { label: "Real anotado en el presupuesto", valor: t.balanceReal, detalle: `${fmt(t.ingresoReal)} − ${fmt(t.gastoReal)}` },
    { label: `Real según la contabilidad (${anio})`, valor: balanceContabilidad, detalle: "movimientos de ese año" },
  ];

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
      <div className="flex items-center justify-between mb-3 gap-2">
        <h3 className="text-sm font-bold text-gray-700 flex items-center gap-1.5">
          <PiggyBank className="w-4 h-4 text-[#630027]" /> Presupuesto
        </h3>
        {anios.length > 1 && (
          <select value={anio} onChange={e => setAnio(parseInt(e.target.value, 10))}
            className="border border-gray-200 rounded-lg px-2 py-1 text-xs bg-white">
            {anios.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        )}
      </div>
      <div className="space-y-2">
        {filas.map(f => (
          <div key={f.label} className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm text-gray-700">{f.label}</p>
              <p className="text-[11px] text-gray-400">{f.detalle}</p>
            </div>
            <p className={`text-sm font-bold flex-shrink-0 ${f.valor >= 0 ? "text-emerald-600" : "text-red-600"}`}>{fmt(f.valor)}</p>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-gray-400 mt-3">
        Solo para comparar: el presupuesto no se suma al dinero total, porque sus importes reales son los mismos
        gastos e ingresos que ya están en la contabilidad.
      </p>
    </div>
  );
}
