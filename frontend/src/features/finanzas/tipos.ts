// Entidades propias de Finanzas (campos como en la API: backend/API.md y los
// *Response.java de los paquetes fee, cashmovement, budget y recordedpayment).

import type { EntidadBase } from "@/api/client";

/** Cuota de un integrante. Con `mes` ("2026-05") es una cuota mensual. */
export interface Cuota extends EntidadBase {
  integrante_id: string;
  integrante_nombre: string;
  concepto: string;
  importe: number;
  pagada: boolean;
  /** Día ("2026-03-01"). Al enviar se acepta fecha con hora. */
  fecha_pago?: string | null;
  mes?: string | null;
}

export type TipoMovimiento = "ingreso" | "gasto";

/** Movimiento del libro de caja. `cantidad` lleva signo: + ingreso, − gasto. */
export interface MovimientoCaja extends EntidadBase {
  cantidad: number;
  tipo?: TipoMovimiento | null;
  concepto: string;
  categoria?: string | null;
  fecha: string;
  fuente?: string | null;
  notas?: string | null;
  usuario?: string | null;
}

/** Partida de gasto. Las del Panel de cargos llevan `apartado` (y `importe`). */
export interface PartidaPresupuesto {
  concepto?: string;
  categoria?: string;
  importe_estimado?: number;
  importe_real?: number;
  apartado?: string;
  importe?: number;
  [campo: string]: unknown;
}

export interface IngresoPresupuesto {
  concepto?: string;
  importe_estimado?: number;
  importe_real?: number;
  [campo: string]: unknown;
}

export interface Presupuesto extends EntidadBase {
  anio: number;
  /** No está en el backend; se conserva por compatibilidad con datos viejos. */
  titulo?: string | null;
  partidas: PartidaPresupuesto[];
  ingresos: IngresoPresupuesto[];
}

export interface PagoRegistrado extends EntidadBase {
  importe: number;
  persona: string;
  integrante_id?: string | null;
  registrado_por?: string | null;
  registrado_por_id?: string | null;
  /** No está en el backend; Contabilidad lo usa si viene. */
  nota?: string | null;
}

// ── Contabilidad ─────────────────────────────────────────────

/** De dónde sale un movimiento consolidado de Contabilidad. */
export type FuenteMovimiento =
  | "manual" | "ticket" | "cuota" | "cerveza" | "loteria" | "pago" | "deuda" | "compra";

/** Movimiento normalizado de Contabilidad (cantidad siempre positiva). */
export interface MovimientoContable {
  fecha?: string | null;
  concepto: string;
  categoria: string;
  tipo: TipoMovimiento;
  cantidad: number;
  usuario?: string | null;
  fuente: FuenteMovimiento;
  notas?: string | null;
}

/** Debe/haber de una persona. Balance = debe − haber (positivo: debe dinero). */
export interface BalanceUsuario {
  nombre: string;
  debe: number;
  haber: number;
  detalle: string[];
}

export interface PendienteProveedores {
  total: number;
  cantidad: number;
}

// ── Tesorería ────────────────────────────────────────────────

export interface MovimientoTesoreria {
  id: string;
  fecha: string;
  concepto: string;
  importe: number;
  tipo: TipoMovimiento;
  origen: "Cuotas" | "Compras" | "Caja";
}
