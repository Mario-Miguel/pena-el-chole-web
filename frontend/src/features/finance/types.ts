// Entidades propias de Finanzas (campos como en la API: backend/API.md y los
// *Response.java de los paquetes fee, cashmovement, budget y recordedpayment).

import type { EntityBase } from "@/api/client";

/** Cuota de un integrante. Con `mes` ("2026-05") es una cuota mensual. */
export interface Fee extends EntityBase {
  integrante_id: string;
  integrante_nombre: string;
  concepto: string;
  importe: number;
  pagada: boolean;
  /** Día ("2026-03-01"). Al enviar se acepta fecha con hora. */
  fecha_pago?: string | null;
  mes?: string | null;
}

export type MovementType = "ingreso" | "gasto";

/** Movimiento del libro de caja. `cantidad` lleva signo: + ingreso, − gasto. */
export interface CashMovement extends EntityBase {
  cantidad: number;
  tipo?: MovementType | null;
  concepto: string;
  categoria?: string | null;
  fecha: string;
  fuente?: string | null;
  notas?: string | null;
  usuario?: string | null;
}

/** Partida de gasto. Las del Panel de cargos llevan `apartado` (y `importe`). */
export interface BudgetItem {
  concepto?: string;
  categoria?: string;
  importe_estimado?: number;
  importe_real?: number;
  apartado?: string;
  importe?: number;
  [campo: string]: unknown;
}

export interface BudgetIncome {
  concepto?: string;
  importe_estimado?: number;
  importe_real?: number;
  [campo: string]: unknown;
}

export interface Budget extends EntityBase {
  anio: number;
  /** No está en el backend; se conserva por compatibilidad con datos viejos. */
  titulo?: string | null;
  partidas: BudgetItem[];
  ingresos: BudgetIncome[];
}

export interface RecordedPayment extends EntityBase {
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
export type MovementSource =
  | "manual" | "ticket" | "cuota" | "cerveza" | "loteria" | "pago" | "deuda" | "compra";

/** Movimiento normalizado de Contabilidad (cantidad siempre positiva). */
export interface AccountingMovement {
  fecha?: string | null;
  concepto: string;
  categoria: string;
  tipo: MovementType;
  cantidad: number;
  usuario?: string | null;
  fuente: MovementSource;
  notas?: string | null;
}

/** Debe/haber de una persona. Balance = debe − haber (positivo: debe dinero). */
export interface UserBalance {
  nombre: string;
  debe: number;
  haber: number;
  detalle: string[];
}

export interface SupplierPending {
  total: number;
  cantidad: number;
}

// ── Tesorería ────────────────────────────────────────────────

export interface TreasuryMovement {
  id: string;
  fecha: string;
  concepto: string;
  importe: number;
  tipo: MovementType;
  origen: "Cuotas" | "Compras" | "Caja";
}
