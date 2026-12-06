// Exportar la recaudación de lotería a CSV (descarga) o PDF (ventana de impresión).

import { euros } from "@/shared/lib/format";
import { filterByYear, slipPrice, sum, ticketBooksOf } from "./logic";
import type { Lottery, TicketBook } from "./types";

const nombreTitular = (t: TicketBook) => `${t.integrante_nombre || ""}${t.externo ? " (externo)" : ""}`;

/** Filas del CSV (con cabecera), una por talonario y un total por campaña. */
export function csvRows(loterias: readonly Lottery[], talonarios: readonly TicketBook[], anio: number | null) {
  const filas: Array<Array<string | number>> = [[
    "Campaña", "Precio/participación", "Fecha límite", "Estado", "Socio", "Nº inicio", "Nº fin",
    "Asignadas", "Vendidas", "Pendientes", "Recaudado (€)", "Entregado",
  ]];
  filterByYear(loterias, anio).forEach(l => {
    const tals = ticketBooksOf(talonarios, l.id);
    const precio = slipPrice(l);
    if (tals.length === 0) {
      filas.push([l.nombre, l.precio_participacion, l.fecha_limite || "", l.estado, "", "", "", "", "", "", "", ""]);
      return;
    }
    tals.forEach(t => {
      const vendidas = t.cantidad_vendida || 0;
      filas.push([
        l.nombre, l.precio_participacion, l.fecha_limite || "", l.estado, nombreTitular(t),
        t.numeros_inicio, t.numeros_fin, t.cantidad_asignada || 0, vendidas,
        Math.max(0, (t.cantidad_asignada || 0) - vendidas), (vendidas * precio).toFixed(2), t.entregado ? "Sí" : "No",
      ]);
    });
    const vendidas = sum(tals, "cantidad_vendida");
    const asignadas = sum(tals, "cantidad_asignada");
    filas.push([`TOTAL — ${l.nombre}`, "", "", "", "", "", "", asignadas, vendidas, asignadas - vendidas, (vendidas * precio).toFixed(2), ""]);
    filas.push([]);
  });
  return filas;
}

export function exportCsv(loterias: readonly Lottery[], talonarios: readonly TicketBook[], anio: number | null) {
  const csv = csvRows(loterias, talonarios, anio)
    .map(fila => fila.map(v => `"${String(v).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `loteria_${anio || "todas"}_${new Date().toISOString().substring(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const escapar = (v: unknown) =>
  String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

/** Colores del informe a partir del color de marca configurado (la ventana nueva no tiene el CSS de la app). */
function coloresInforme() {
  const css = getComputedStyle(document.documentElement);
  const h = css.getPropertyValue("--brand-h").trim() || "337";
  const s = css.getPropertyValue("--brand-s").trim() || "100%";
  const l = css.getPropertyValue("--brand-l").trim() || "19%";
  return { marca: `hsl(${h} ${s} ${l})`, suave: `hsl(${h} 60% 97%)`, total: `hsl(${h} 40% 91%)` };
}

export function reportHtml(
  loterias: readonly Lottery[], talonarios: readonly TicketBook[], anio: number | null,
  colores: { marca: string; suave: string; total: string },
): string {
  const hoy = new Date().toLocaleDateString("es-ES", { day: "2-digit", month: "long", year: "numeric" });
  let html = `<html><head><meta charset="utf-8"/><title>Lotería</title>
  <style>
    body { font-family: Arial, sans-serif; font-size: 12px; color: hsl(0 0% 20%); padding: 24px; }
    h1 { color: ${colores.marca}; font-size: 20px; margin-bottom: 4px; }
    h2 { color: ${colores.marca}; font-size: 14px; margin: 16px 0 6px; border-bottom: 2px solid ${colores.marca}; padding-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
    th { background: ${colores.marca}; color: white; padding: 6px 8px; text-align: left; font-size: 11px; }
    td { padding: 5px 8px; border-bottom: 1px solid hsl(0 0% 93%); font-size: 11px; }
    tr:nth-child(even) td { background: ${colores.suave}; }
    .total-row td { font-weight: bold; background: ${colores.total} !important; }
    .subtitle { color: hsl(0 0% 53%); font-size: 11px; margin-bottom: 16px; }
  </style></head><body>
  <h1>🎫 Lotería — Informe de Recaudación</h1>
  <p class="subtitle">Generado el ${hoy}${anio ? ` · Año ${anio}` : " · Todas las campañas"}</p>`;

  filterByYear(loterias, anio).forEach(l => {
    const tals = ticketBooksOf(talonarios, l.id);
    const precio = slipPrice(l);
    const vendidasTot = sum(tals, "cantidad_vendida");
    const asignadasTot = sum(tals, "cantidad_asignada");
    html += `<h2>${escapar(l.nombre)}</h2><table><thead><tr>
      <th>Socio</th><th>Nº inicio</th><th>Nº fin</th><th>Asignadas</th><th>Vendidas</th><th>Pendientes</th><th>Recaudado (€)</th><th>Entregado</th>
    </tr></thead><tbody>`;
    tals.forEach(t => {
      const vendidas = t.cantidad_vendida || 0;
      const asignadas = t.cantidad_asignada || 0;
      html += `<tr><td>${escapar(nombreTitular(t))}</td><td>${escapar(t.numeros_inicio)}</td><td>${escapar(t.numeros_fin)}</td>`
        + `<td>${asignadas}</td><td>${vendidas}</td><td>${Math.max(0, asignadas - vendidas)}</td>`
        + `<td>${euros(vendidas * precio)}</td><td>${t.entregado ? "✓ Sí" : "No"}</td></tr>`;
    });
    html += `<tr class="total-row"><td colspan="3">TOTAL</td><td>${asignadasTot}</td><td>${vendidasTot}</td>`
      + `<td>${Math.max(0, asignadasTot - vendidasTot)}</td><td>${euros(vendidasTot * precio)}</td><td></td></tr></tbody></table>`;
  });
  return html + "</body></html>";
}

/** Abre el informe en una ventana nueva y lanza la impresión (guardar como PDF). Devuelve false si el navegador la bloquea. */
export function exportPdf(loterias: readonly Lottery[], talonarios: readonly TicketBook[], anio: number | null): boolean {
  const ventana = window.open("", "_blank");
  if (!ventana) return false;
  ventana.document.write(reportHtml(loterias, talonarios, anio, coloresInforme()));
  ventana.document.close();
  ventana.focus();
  setTimeout(() => ventana.print(), 400);
  return true;
}
