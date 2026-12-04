// Tipos de la funcionalidad de cerveza. Los campos son los de la API (backend/API.md).

import type { EntidadBase } from "@/api/client";

export interface LoteCerveza extends EntidadBase {
  tipo: string | null;
  cantidad: number;
  /** Coste total del lote (€). */
  coste: number;
  /** Día, "2026-03-01". */
  fecha: string;
  notas?: string | null;
  stock_minimo?: number | null;
  /** Consumidas que se corrigen a mano, aparte del consumo apuntado. */
  consumido_ajuste?: number | null;
}

export interface ConsumoCerveza extends EntidadBase {
  cantidad: number;
  /** null = invitados. */
  integrante_id: string | null;
  tipo: string | null;
  archivado?: boolean;
  anio_archivo?: number | null;
}

export interface CervezaPago extends EntidadBase {
  /** null = invitados. */
  integrante_id: string | null;
  /** Puede ser negativo (descuentos y correcciones). */
  importe: number;
  /** Instante ISO. */
  fecha?: string | null;
  notas?: string | null;
  archivado?: boolean;
  anio_archivo?: number | null;
}

/** Cuenta calculada de una persona (o de los invitados). */
export interface CuentaCerveza {
  /** integrante_id, o INVITADOS_ID. */
  id: string;
  integranteId: string | null;
  nombre: string;
  categoria: string | null;
  cervezas: number;
  pagado: number;
}

/** Resumen de un año archivado (JSON en AppConfig `cerveza_archivo_<año>_<ts>`). */
export interface DatosArchivoCerveza {
  anio?: number;
  total?: number;
  precio?: number;
  entradas?: Array<{ nombre: string; integrante_id: string | null; cervezas: number; pagado: number }>;
  pagos?: Array<{ nombre?: string; integrante_id: string | null; importe: number; fecha?: string | null; notas?: string | null }>;
  /** Archivos antiguos que no eran JSON. */
  resumen?: string;
}

export interface ArchivoCerveza {
  id: string;
  anio: string;
  datos: DatosArchivoCerveza;
}

export interface StockTipo {
  tipo: string;
  total: number;
  /** Consumo apuntado (ConsumoCerveza sin archivar) de ese tipo. */
  consumido: number;
  consumido_ajuste: number;
  stock_minimo: number;
  restante: number;
  bajo: boolean;
}

/** Cervezas apuntadas sin guardar: clave de cuenta → tipos (null sin inventario). */
export type Pendientes = Record<string, Array<string | null>>;

export type ModoPago = "sumar" | "restar" | "set";
